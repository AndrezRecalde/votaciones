<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;

/**
 * Reparto de escaños por el método Webster: los votos de cada lista se dividen
 * para la serie de impares 1, 3, 5, 7... y los escaños se entregan a los
 * cocientes más altos.
 */
class WebsterService
{
    /** Dignidades que se reparten con Webster (tipo_dignidad = 'W'). */
    public const ASAMBLEISTAS_NACIONALES = 2;
    public const ASAMBLEISTAS_PROVINCIALES = 3;
    public const CONCEJALES_URBANOS = 6;
    public const CONCEJALES_RURALES = 7;
    public const JUNTAS_PARROQUIALES = 8;

    /** Escaños fijos cuando no dependen de una tabla de configuración. */
    private const ESCANIOS_ASAMBLEISTAS_NACIONALES = 15;
    private const VOCALES_JUNTA_PARROQUIAL = 5;

    /**
     * Número de escaños que se reparten para la dignidad en el distrito indicado.
     * Devuelve null cuando no hay configuración para ese distrito.
     */
    public function escaniosPara(int $dignidadId, ?int $provinciaId, ?int $cantonId): ?int
    {
        return match ($dignidadId) {
            self::ASAMBLEISTAS_NACIONALES => self::ESCANIOS_ASAMBLEISTAS_NACIONALES,
            self::ASAMBLEISTAS_PROVINCIALES => $provinciaId
                ? DB::table('cantidad_asambleistas')->where('provincia_id', $provinciaId)->value('cantidad')
                : null,
            self::CONCEJALES_URBANOS => $cantonId
                ? DB::table('cantidad_concejales')->where('canton_id', $cantonId)->value('cantidad_urbanos')
                : null,
            self::CONCEJALES_RURALES => $cantonId
                ? DB::table('cantidad_concejales')->where('canton_id', $cantonId)->value('cantidad_rurales')
                : null,
            self::JUNTAS_PARROQUIALES => self::VOCALES_JUNTA_PARROQUIAL,
            default => null,
        };
    }

    /**
     * Reparte $escanios entre las listas.
     *
     * @param  array<int, array{candidato_id:int, total_votos:int}>  $listas
     * @return array{
     *     divisores: int[],
     *     escanios_por_lista: array<int, int>,
     *     asignaciones: array<int, array{orden:int, candidato_id:int, divisor:int, cociente:float}>,
     *     empate_ultimo_escanio: bool
     * }
     */
    public function distribuir(array $listas, int $escanios): array
    {
        $divisores = [];
        for ($i = 0; $i < $escanios; $i++) {
            $divisores[] = 2 * $i + 1;
        }

        $cocientes = [];
        foreach ($listas as $posicion => $lista) {
            $votos = (int) $lista['total_votos'];
            if ($votos <= 0) {
                continue;
            }
            foreach ($divisores as $divisor) {
                $cocientes[] = [
                    'candidato_id' => (int) $lista['candidato_id'],
                    'divisor'      => $divisor,
                    'cociente'     => $votos / $divisor,
                    'votos'        => $votos,
                    'posicion'     => $posicion,
                ];
            }
        }

        // Mayor cociente primero; a igual cociente, la lista con más votos y luego la de menor posición.
        usort($cocientes, fn ($a, $b) => [$b['cociente'], $b['votos'], $a['posicion']]
            <=> [$a['cociente'], $a['votos'], $b['posicion']]);

        $ganadores = array_slice($cocientes, 0, $escanios);

        $escaniosPorLista = [];
        $asignaciones = [];
        foreach ($ganadores as $indice => $cociente) {
            $id = $cociente['candidato_id'];
            $escaniosPorLista[$id] = ($escaniosPorLista[$id] ?? 0) + 1;
            $asignaciones[] = [
                'orden'        => $indice + 1,
                'candidato_id' => $id,
                'divisor'      => $cociente['divisor'],
                'cociente'     => round($cociente['cociente'], 2),
            ];
        }

        // Si el último escaño empata con el primer cociente que quedó fuera, la ley manda sorteo.
        $empate = count($ganadores) === $escanios
            && isset($cocientes[$escanios])
            && abs($cocientes[$escanios]['cociente'] - $ganadores[$escanios - 1]['cociente']) < 1e-9;

        return [
            'divisores'             => $divisores,
            'escanios_por_lista'    => $escaniosPorLista,
            'asignaciones'          => $asignaciones,
            'empate_ultimo_escanio' => $empate,
        ];
    }
}
