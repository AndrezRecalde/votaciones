import { useEffect } from "react";
import {
    Badge,
    Container,
    Divider,
    Grid,
    Group,
    LoadingOverlay,
    Paper,
    SimpleGrid,
    Stack,
    Text,
} from "@mantine/core";
import {
    AlertSection,
    BadgeElement,
    ChartResultado,
    StatEscrutinio,
    TitlePage,
    WebsterBusqueda,
    WebsterDistribucion,
    WebsterTable,
} from "../../components";
import { useFechaStore, useResultadoStore, useTitleHook } from "../../hooks";
import Swal from "sweetalert2";

/* Dignidad seleccionada al abrir la página: CONCEJALES URBANOS */
const DIGNIDAD_CURRENT = 6;

const formatoVotos = new Intl.NumberFormat("es-EC");

const ResumenVotos = ({ totalDeVotos }) => {
    const validos = totalDeVotos?.total_votos_validos ?? 0;
    const blancos = totalDeVotos?.total_votos_blancos ?? 0;
    const nulos = totalDeVotos?.total_votos_nulos ?? 0;
    const emitidos = validos + blancos + nulos;
    const porcentaje = (valor) =>
        emitidos ? `${((valor * 100) / emitidos).toFixed(2)} %` : "—";

    const items = [
        { label: "Votos válidos", valor: validos },
        { label: "Votos en blanco", valor: blancos },
        { label: "Votos nulos", valor: nulos },
    ];

    return (
        <SimpleGrid cols={{ base: 1, xs: 3, md: 1 }} spacing="sm" mt={10}>
            {items.map((item) => (
                <Paper key={item.label} withBorder shadow="md" p="md">
                    <Text size="sm" fw={700}>
                        {item.label}
                    </Text>
                    <Group justify="space-between" align="baseline">
                        <Text fz={22} fw={700}>
                            {formatoVotos.format(item.valor)}
                        </Text>
                        <Text size="sm" c="dimmed">
                            {porcentaje(item.valor)} de emitidos
                        </Text>
                    </Group>
                </Paper>
            ))}
        </SimpleGrid>
    );
};

const ResultadosWebsterPage = () => {
    useTitleHook("Elecciones | Webster");
    const { fechaActual } = useFechaStore();
    const {
        isLoading,
        pageLoad,
        message,
        errores,
        totalDeVotos,
        webster,
        startClearResultados,
    } = useResultadoStore();

    useEffect(() => {
        return () => {
            startClearResultados();
        };
    }, []);

    useEffect(() => {
        if (message !== undefined) {
            Swal.fire({
                icon: message.status,
                text: message.msg,
                showConfirmButton: false,
                timer: 1800,
            });
        }
    }, [message]);

    useEffect(() => {
        if (errores !== undefined) {
            Swal.fire({
                icon: "error",
                title: "Opps...",
                text: errores,
                confirmButtonColor: "#094293",
            });
        }
    }, [errores]);

    const distrito = webster
        ? [webster.nombre_canton, webster.nombre_parroquia, webster.nombre_zona]
              .filter(Boolean)
              .join(" · ")
        : "";

    return (
        <Container size={1400}>
            <TitlePage order={2}>Resultados Webster</TitlePage>
            <Text c="dimmed" size="sm">
                Reparto de escaños de concejales urbanos, concejales rurales y
                vocales de juntas parroquiales por el método Webster.
            </Text>
            <Divider my="md" />
            <LoadingOverlay
                visible={isLoading}
                zIndex={1000}
                overlayProps={{ radius: "sm", blur: 2 }}
            />

            <WebsterBusqueda dig={DIGNIDAD_CURRENT} />

            {pageLoad && webster ? (
                <Stack mt="lg">
                    <Group justify="space-between">
                        <Group gap="xs">
                            <BadgeElement variant="filled">
                                {webster.nombre_dignidad}
                            </BadgeElement>
                            {distrito ? (
                                <Badge size="lg" radius="md" variant="light">
                                    {distrito}
                                </Badge>
                            ) : null}
                        </Group>
                        <BadgeElement variant="default">
                            {`Fecha & Hora del reporte: ${fechaActual()}`}
                        </BadgeElement>
                    </Group>

                    <Grid>
                        <Grid.Col span={{ base: 12, md: 4 }}>
                            <StatEscrutinio />
                            <ResumenVotos totalDeVotos={totalDeVotos} />
                        </Grid.Col>
                        <Grid.Col span={{ base: 12, md: 8 }} mt={10}>
                            <WebsterDistribucion />
                            <WebsterTable />
                        </Grid.Col>
                        <Grid.Col span={12}>
                            <ChartResultado />
                        </Grid.Col>
                    </Grid>
                </Stack>
            ) : (
                <AlertSection variant="light" color="blue" title="Cómo consultar">
                    Seleccione la dignidad y el cantón (para Juntas
                    Parroquiales, también la parroquia) y presione Realizar
                    Búsqueda. El reparto de escaños se calcula dentro de ese
                    distrito.
                </AlertSection>
            )}
        </Container>
    );
};

export default ResultadosWebsterPage;
