import {
    Alert,
    Badge,
    Box,
    Card,
    Group,
    Stack,
    Table,
    Text,
    Tooltip,
} from "@mantine/core";
import { IconAlertTriangle } from "@tabler/icons-react";
import { TitlePage } from "../../../components";
import { useResultadoStore } from "../../../hooks";
import { WebsterColorLista as ColorLista } from "./WebsterColorLista";
import { tinte } from "./websterHelpers";

const formatoVotos = new Intl.NumberFormat("es-EC");
const formatoCociente = new Intl.NumberFormat("es-EC", {
    maximumFractionDigits: 2,
});

/* Resumen del reparto: escaños por lista y orden de asignación. */
export const WebsterDistribucion = () => {
    const { webster } = useResultadoStore();

    if (!webster) return null;

    const { listas, asignaciones, escanios, empate_ultimo_escanio } = webster;
    const porId = new Map(listas.map((lista) => [lista.candidato_id, lista]));

    const ordenadas = [...listas].sort(
        (a, b) => b.escanios - a.escanios || b.total_votos - a.total_votos
    );

    return (
        <Card withBorder shadow="sm" radius="md">
            <Stack gap="sm">
                <Group justify="space-between" align="flex-end">
                    <TitlePage order={4}>Distribución de escaños</TitlePage>
                    <Text size="sm" c="dimmed">
                        {escanios} {escanios === 1 ? "escaño" : "escaños"} a
                        repartir
                    </Text>
                </Group>

                {/* Un bloque por escaño, en el orden en que se asignó */}
                <Group gap={6}>
                    {asignaciones.map((a) => {
                        const lista = porId.get(a.candidato_id);
                        return (
                            <Tooltip
                                key={a.orden}
                                label={`Escaño ${a.orden}: ${lista?.nombre_candidato} (${formatoCociente.format(a.cociente)} = votos ÷ ${a.divisor})`}
                            >
                                <Box
                                    w={44}
                                    h={44}
                                    style={{
                                        borderRadius: 8,
                                        background: lista?.color,
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                    }}
                                >
                                    <Text
                                        size="xs"
                                        fw={800}
                                        c="white"
                                        style={{
                                            textShadow:
                                                "0 0 3px rgba(0,0,0,0.6)",
                                        }}
                                    >
                                        {lista?.sigla}
                                    </Text>
                                </Box>
                            </Tooltip>
                        );
                    })}
                </Group>

                {empate_ultimo_escanio ? (
                    <Alert
                        color="yellow"
                        variant="light"
                        icon={<IconAlertTriangle />}
                    >
                        El último escaño empata con el siguiente cociente. Según
                        la normativa, el empate se resuelve por sorteo.
                    </Alert>
                ) : null}

                <Table verticalSpacing={6} withTableBorder>
                    <Table.Thead>
                        <Table.Tr>
                            <Table.Th>Lista</Table.Th>
                            <Table.Th ta="right">Votos</Table.Th>
                            <Table.Th ta="center">Escaños</Table.Th>
                        </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                        {ordenadas.map((lista) => (
                            <Table.Tr
                                key={lista.candidato_id}
                                style={{
                                    background: lista.escanios
                                        ? tinte(lista.color, "1f")
                                        : undefined,
                                    opacity: lista.escanios ? 1 : 0.65,
                                }}
                            >
                                <Table.Td>
                                    <Group gap={8} wrap="nowrap">
                                        <ColorLista color={lista.color} />
                                        <Text size="sm" fw={600}>
                                            {lista.sigla}
                                        </Text>
                                        <Text size="sm" c="dimmed" truncate>
                                            {lista.nombre_candidato}
                                        </Text>
                                    </Group>
                                </Table.Td>
                                <Table.Td ta="right">
                                    {formatoVotos.format(lista.total_votos)}
                                </Table.Td>
                                <Table.Td ta="center">
                                    <Badge
                                        variant={
                                            lista.escanios ? "filled" : "default"
                                        }
                                        color={lista.escanios ? "dark" : "gray"}
                                    >
                                        {lista.escanios}
                                    </Badge>
                                </Table.Td>
                            </Table.Tr>
                        ))}
                    </Table.Tbody>
                </Table>
            </Stack>
        </Card>
    );
};
