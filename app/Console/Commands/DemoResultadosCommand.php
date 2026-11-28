<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Genera datos ficticios de resultados (organizaciones, candidatos, actas y votos)
 * para probar las páginas de resultados. Todo lo que crea queda marcado:
 * las organizaciones por su sigla y las actas con cod_cne "DEMO-...", de modo que
 * `--limpiar` borra solo estos datos.
 */
class DemoResultadosCommand extends Command
{
    protected $signature = 'demo:resultados
                            {--canton=ATACAMES : Nombre del cantón donde se generan las actas}
                            {--cobertura=0.92 : Proporción de juntas con acta digitada (0 a 1)}
                            {--limpiar : Elimina los datos de prueba y termina}';

    protected $description = 'Crea (o elimina) datos ficticios de resultados para Prefectos, Alcaldes, Concejales y Juntas Parroquiales';

    private const PREFIJO_ACTA = 'DEMO-';

    private const PREFECTOS = 4;
    private const ALCALDES = 5;
    private const CONCEJALES_URBANOS = 6;
    private const CONCEJALES_RURALES = 7;
    private const JUNTAS_PARROQUIALES = 8;

    private const DISTRITO_PROVINCIAL = 1;
    private const DISTRITO_CANTONAL = 2;
    private const DISTRITO_PARROQUIAL = 3;

    /** Organizaciones ficticias: sigla => [nombre, número de lista, color]. */
    private const ORGANIZACIONES = [
        'MMV' => ['MOVIMIENTO MANGLAR VIVO', 11, '#2f9e44'],
        'PMA' => ['PARTIDO MAREA AZUL', 14, '#1971c2'],
        'MRP' => ['MOVIMIENTO RAICES DEL PACIFICO', 22, '#f08c00'],
        'PHN' => ['PARTIDO HORIZONTE NUEVO', 35, '#e03131'],
        'MSN' => ['MOVIMIENTO SOL NACIENTE', 47, '#fcc419'],
        'PPL' => ['PARTIDO PUERTO LIBRE', 62, '#7048e8'],
    ];

    /** Candidatos unipersonales ficticios: [sigla, nombre, peso de votación]. */
    private const PREFECTOS_CANDIDATOS = [
        ['MMV', 'ROSA ELENA QUIÑONEZ BATALLA', 34],
        ['PMA', 'JORGE LUIS CAICEDO ANGULO', 27],
        ['MRP', 'PATRICIA MONTAÑO VALENCIA', 18],
        ['PHN', 'WILSON ESTUPIÑAN CORTEZ', 13],
        ['MSN', 'DAYANA PRECIADO MINA', 8],
    ];

    private const ALCALDES_CANDIDATOS = [
        ['PMA', 'CARLOS ANDRES BONE ORTIZ', 31],
        ['MMV', 'MARIA FERNANDA ARROYO CASTILLO', 29],
        ['PHN', 'LUIS ENRIQUE COROZO MENDOZA', 21],
        ['PPL', 'GINA PAOLA NAZARENO AYOVI', 12],
        ['MRP', 'FABIAN QUINTERO REASCO', 7],
    ];

    /** Pesos de votación por lista para las dignidades pluripersonales. */
    private const PESOS_URBANOS = ['MMV' => 30, 'PMA' => 24, 'PHN' => 17, 'MRP' => 13, 'PPL' => 10, 'MSN' => 6];
    private const PESOS_RURALES = ['PMA' => 28, 'MRP' => 25, 'MMV' => 19, 'PHN' => 12, 'MSN' => 10, 'PPL' => 6];
    private const PESOS_JUNTA = [36, 22, 17, 12, 8];

    public function handle(): int
    {
        if ($this->option('limpiar')) {
            DB::transaction(fn () => $this->limpiar());
            $this->info('Datos de prueba eliminados.');
            return self::SUCCESS;
        }

        $canton = DB::table('cantones')->where('nombre_canton', $this->option('canton'))->first();
        if (!$canton) {
            $this->error("No existe el cantón {$this->option('canton')}.");
            return self::FAILURE;
        }

        $cobertura = max(0.0, min(1.0, (float) $this->option('cobertura')));
        $usuarioId = DB::table('users')->min('id');
        if (!$usuarioId) {
            $this->error('Se necesita al menos un usuario para registrar las actas.');
            return self::FAILURE;
        }

        mt_srand(2025); // Resultados reproducibles

        $resumen = DB::transaction(function () use ($canton, $cobertura, $usuarioId) {
            $this->limpiar();

            $organizaciones = $this->crearOrganizaciones();
            $provincia = (int) $canton->provincia_id;
            $cantonId = (int) $canton->id;

            $parroquias = DB::table('parroquias')->where('canton_id', $cantonId)->get()->keyBy('id');
            $rurales = $parroquias->where('tipo', 'R');

            // Candidatos por dignidad: candidato_id => peso
            $prefectos = $this->crearUnipersonales(self::PREFECTOS, self::PREFECTOS_CANDIDATOS, $organizaciones,
                self::DISTRITO_PROVINCIAL, $provincia, null, null);
            $alcaldes = $this->crearUnipersonales(self::ALCALDES, self::ALCALDES_CANDIDATOS, $organizaciones,
                self::DISTRITO_CANTONAL, $provincia, $cantonId, null);
            $urbanos = $this->crearListas(self::CONCEJALES_URBANOS, self::PESOS_URBANOS, $organizaciones,
                self::DISTRITO_CANTONAL, $provincia, $cantonId, null);
            $ruralesListas = $this->crearListas(self::CONCEJALES_RURALES, self::PESOS_RURALES, $organizaciones,
                self::DISTRITO_CANTONAL, $provincia, $cantonId, null);

            // En cada parroquia rural compiten cinco listas con un orden de fuerza distinto.
            $juntasParroquiales = [];
            $siglas = array_keys(self::ORGANIZACIONES);
            foreach ($rurales->values() as $i => $parroquia) {
                $rotadas = array_merge(array_slice($siglas, $i % 6), array_slice($siglas, 0, $i % 6));
                $pesos = array_combine(array_slice($rotadas, 0, 5), self::PESOS_JUNTA);
                $juntasParroquiales[$parroquia->id] = $this->crearListas(self::JUNTAS_PARROQUIALES, $pesos,
                    $organizaciones, self::DISTRITO_PARROQUIAL, $provincia, $cantonId, (int) $parroquia->id);
            }

            $juntas = DB::table('juntas as j')
                ->join('zonas as z', 'z.id', 'j.zona_id')
                ->whereIn('z.parroquia_id', $parroquias->keys())
                ->orderBy('j.id')
                ->get(['j.id', 'j.zona_id', 'z.parroquia_id']);

            $conteo = array_fill_keys([self::PREFECTOS, self::ALCALDES, self::CONCEJALES_URBANOS,
                self::CONCEJALES_RURALES, self::JUNTAS_PARROQUIALES], 0);

            foreach ($juntas as $junta) {
                $parroquia = $parroquias[$junta->parroquia_id];
                $electores = mt_rand(280, 350);

                $dignidades = [self::PREFECTOS => $prefectos, self::ALCALDES => $alcaldes];
                if ($parroquia->tipo === 'U') {
                    $dignidades[self::CONCEJALES_URBANOS] = $urbanos;
                } else {
                    $dignidades[self::CONCEJALES_RURALES] = $ruralesListas;
                    $dignidades[self::JUNTAS_PARROQUIALES] = $juntasParroquiales[$parroquia->id];
                }

                foreach ($dignidades as $dignidadId => $candidatos) {
                    if ($this->aleatorio() > $cobertura) {
                        continue; // Acta aún no digitada
                    }
                    $this->crearActa($dignidadId, $candidatos, $junta, $parroquia, $provincia, $electores, $usuarioId);
                    $conteo[$dignidadId]++;
                }
            }

            return ['juntas' => $juntas->count(), 'actas' => $conteo];
        });

        $nombres = DB::table('dignidades')->pluck('nombre_dignidad', 'id');
        $this->info("Datos de prueba creados en el cantón {$canton->nombre_canton} ({$resumen['juntas']} juntas).");
        $this->table(['Dignidad', 'Actas'], collect($resumen['actas'])
            ->map(fn ($total, $id) => [$nombres[$id] ?? $id, $total])->values()->all());

        return self::SUCCESS;
    }

    private function limpiar(): void
    {
        // acta_candidato y candidato_distrito se borran en cascada.
        DB::table('actas')->where('cod_cne', 'like', self::PREFIJO_ACTA . '%')->delete();
        DB::table('organizaciones')
            ->whereIn('sigla', array_keys(self::ORGANIZACIONES))
            ->whereIn('nombre_organizacion', array_column(self::ORGANIZACIONES, 0))
            ->delete();
    }

    /** @return array<string, int> sigla => organizacion_id */
    private function crearOrganizaciones(): array
    {
        $ids = [];
        foreach (self::ORGANIZACIONES as $sigla => [$nombre, $numero, $color]) {
            $ids[$sigla] = DB::table('organizaciones')->insertGetId([
                'nombre_organizacion' => $nombre,
                'numero_organizacion' => $numero,
                'sigla'               => $sigla,
                'color'               => $color,
                'created_at'          => now(),
                'updated_at'          => now(),
            ]);
        }
        return $ids;
    }

    /** @return array<int, int> candidato_id => peso */
    private function crearUnipersonales(int $dignidadId, array $candidatos, array $organizaciones,
        int $distrito, int $provincia, ?int $canton, ?int $parroquia): array
    {
        $resultado = [];
        foreach ($candidatos as [$sigla, $nombre, $peso]) {
            $id = $this->crearCandidato($dignidadId, $organizaciones[$sigla], $nombre, $distrito, $provincia, $canton, $parroquia);
            $resultado[$id] = $peso;
        }
        return $resultado;
    }

    /** Listas pluripersonales: el nombre del candidato es el de la organización. */
    private function crearListas(int $dignidadId, array $pesos, array $organizaciones,
        int $distrito, int $provincia, ?int $canton, ?int $parroquia): array
    {
        $resultado = [];
        foreach ($pesos as $sigla => $peso) {
            $nombre = self::ORGANIZACIONES[$sigla][0];
            $id = $this->crearCandidato($dignidadId, $organizaciones[$sigla], $nombre, $distrito, $provincia, $canton, $parroquia);
            $resultado[$id] = $peso;
        }
        return $resultado;
    }

    private function crearCandidato(int $dignidadId, int $organizacionId, string $nombre,
        int $distrito, int $provincia, ?int $canton, ?int $parroquia): int
    {
        $id = DB::table('candidatos')->insertGetId([
            'organizacion_id'  => $organizacionId,
            'dignidad_id'      => $dignidadId,
            'nombre_candidato' => $nombre,
            'activo'           => 1,
            'created_at'       => now(),
            'updated_at'       => now(),
        ]);

        DB::table('candidato_distrito')->insert([
            'candidato_id' => $id,
            'distrito_id'  => $distrito,
            'provincia_id' => $provincia,
            'canton_id'    => $canton,
            'parroquia_id' => $parroquia,
        ]);

        return $id;
    }

    private function crearActa(int $dignidadId, array $candidatos, object $junta, object $parroquia,
        int $provincia, int $electores, int $usuarioId): void
    {
        $sufragantes = (int) round($electores * $this->entre(0.70, 0.86));
        $nulos = (int) round($sufragantes * $this->entre(0.04, 0.08));
        $blancos = (int) round($sufragantes * $this->entre(0.02, 0.06));
        $validos = $sufragantes - $nulos - $blancos;

        $votos = $this->repartirVotos($candidatos, $validos);

        // Unas pocas actas no cuadran: la suma por candidato no coincide con los votos válidos.
        $cuadrada = $this->aleatorio() < 0.93;
        if (!$cuadrada) {
            $votos[array_rand($votos)] += mt_rand(1, 6);
        }

        $actaId = DB::table('actas')->insertGetId([
            'provincia_id'  => $provincia,
            'canton_id'     => $parroquia->canton_id,
            'parroquia_id'  => $parroquia->id,
            'zona_id'       => $junta->zona_id,
            'junta_id'      => $junta->id,
            'dignidad_id'   => $dignidadId,
            'cod_cne'       => self::PREFIJO_ACTA . $junta->id . '-' . $dignidadId,
            'votos_validos' => $validos,
            'votos_blancos' => $blancos,
            'votos_nulos'   => $nulos,
            'cuadrada'      => $cuadrada,
            'legible'       => $this->aleatorio() < 0.96,
            'user_add'      => $usuarioId,
            'estado'        => 1,
            'created_at'    => now(),
            'updated_at'    => now(),
        ]);

        $filas = [];
        foreach ($votos as $candidatoId => $numero) {
            $filas[] = [
                'acta_id'      => $actaId,
                'candidato_id' => $candidatoId,
                'num_votos'    => $numero,
                'created_at'   => now(),
                'updated_at'   => now(),
            ];
        }
        DB::table('acta_candidato')->insert($filas);
    }

    /**
     * Reparte los votos válidos según el peso de cada candidato con algo de ruido por junta.
     * La suma devuelta es exactamente $validos.
     *
     * @return array<int, int> candidato_id => votos
     */
    private function repartirVotos(array $pesos, int $validos): array
    {
        $ajustados = [];
        foreach ($pesos as $id => $peso) {
            $ajustados[$id] = $peso * $this->entre(0.7, 1.3);
        }
        $suma = array_sum($ajustados);

        $votos = [];
        $restos = [];
        foreach ($ajustados as $id => $peso) {
            $exacto = $validos * $peso / $suma;
            $votos[$id] = (int) floor($exacto);
            $restos[$id] = $exacto - $votos[$id];
        }

        arsort($restos);
        $faltan = $validos - array_sum($votos);
        foreach (array_keys($restos) as $id) {
            if ($faltan-- <= 0) {
                break;
            }
            $votos[$id]++;
        }

        return $votos;
    }

    private function aleatorio(): float
    {
        return mt_rand() / mt_getrandmax();
    }

    private function entre(float $min, float $max): float
    {
        return $min + ($max - $min) * $this->aleatorio();
    }
}
