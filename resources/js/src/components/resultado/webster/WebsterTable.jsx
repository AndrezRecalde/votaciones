import { Box, Group, Table, Text } from "@mantine/core";
import { TextSection, TitlePage } from "../../../components";
import { useResultadoStore } from "../../../hooks";
import { WebsterColorLista as ColorLista } from "./WebsterColorLista";
import { tinte } from "./websterHelpers";

const formatoVotos = new Intl.NumberFormat("es-EC");
const formatoCociente = new Intl.NumberFormat("es-EC", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

export const WebsterTable = () => {
    const { webster, totalDeVotos } = useResultadoStore();

    if (!webster) return null;

    const { divisores, listas, asignaciones } = webster;

    // "candidato-divisor" -> orden en que ese cociente obtuvo escaño
    const ganadores = new Map(
        asignaciones.map((a) => [`${a.candidato_id}-${a.divisor}`, a.orden])
    );

    const votosValidos =
        totalDeVotos?.total_votos_validos ||
        listas.reduce((suma, lista) => suma + lista.total_votos, 0);

    const rows = listas.map((lista) => (
        <Table.Tr key={lista.candidato_id}>
            <Table.Td>
                <Group gap={8} wrap="nowrap">
                    <ColorLista color={lista.color} />
                    <Text fw={700} size="sm" style={{ whiteSpace: "nowrap" }}>
                        {lista.numero_organizacion} {lista.sigla}
                    </Text>
                </Group>
            </Table.Td>
            <Table.Td>{lista.nombre_candidato}</Table.Td>
            <Table.Td ta="right">
                <TextSection fz={16} fw={700} ta="right">
                    {formatoVotos.format(lista.total_votos)}
                </TextSection>
            </Table.Td>
            <Table.Td ta="right" style={{ whiteSpace: "nowrap" }}>
                {votosValidos
                    ? `${((lista.total_votos * 100) / votosValidos).toFixed(2)} %`
                    : "—"}
            </Table.Td>
            {lista.cocientes.map((cociente, i) => {
                const orden = ganadores.get(
                    `${lista.candidato_id}-${divisores[i]}`
                );
                return (
                    <Table.Td
                        key={divisores[i]}
                        ta="right"
                        style={
                            orden
                                ? {
                                      background: tinte(lista.color),
                                      boxShadow: `inset 3px 0 0 ${lista.color}`,
                                      fontWeight: 700,
                                  }
                                : undefined
                        }
                    >
                        <Group gap={6} justify="flex-end" wrap="nowrap">
                            {orden ? (
                                <Text
                                    component="span"
                                    size="xs"
                                    fw={800}
                                    px={5}
                                    c="white"
                                    bg="dark.6"
                                    style={{ borderRadius: 4, lineHeight: "18px" }}
                                >
                                    E{orden}
                                </Text>
                            ) : null}
                            <span>{formatoCociente.format(cociente)}</span>
                        </Group>
                    </Table.Td>
                );
            })}
            <Table.Td ta="center">
                <TextSection fz={18} fw={700} ta="center">
                    {lista.escanios}
                </TextSection>
            </Table.Td>
        </Table.Tr>
    ));

    return (
        <Box>
            <TitlePage order={3} mt="md">
                Tabla de cocientes
            </TitlePage>
            <Text size="sm" c="dimmed" mb="sm">
                Los votos de cada lista se dividen para 1, 3, 5, 7… Los{" "}
                {webster.escanios} cocientes más altos obtienen escaño; la
                etiqueta E indica el orden de asignación.
            </Text>
            <Table.ScrollContainer minWidth={820}>
                <Table
                    verticalSpacing="sm"
                    withTableBorder
                    withColumnBorders
                    highlightOnHover
                >
                    <Table.Thead>
                        <Table.Tr>
                            <Table.Th>Lista</Table.Th>
                            <Table.Th>Organización</Table.Th>
                            <Table.Th ta="right">Votos</Table.Th>
                            <Table.Th ta="right">%</Table.Th>
                            {divisores.map((divisor) => (
                                <Table.Th key={divisor} ta="right">
                                    ÷ {divisor}
                                </Table.Th>
                            ))}
                            <Table.Th ta="center">Escaños</Table.Th>
                        </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>{rows}</Table.Tbody>
                </Table>
            </Table.ScrollContainer>
        </Box>
    );
};
