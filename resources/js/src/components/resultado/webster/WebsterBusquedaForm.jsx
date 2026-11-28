import { Box, Select, SimpleGrid, Stack } from "@mantine/core";
import { BtnSubmit } from "../../../components";
import { IconSearch } from "@tabler/icons-react";
import {
    useDignidadStore,
    useJurisdiccionStore,
    useResultadoStore,
} from "../../../hooks";
import {
    DIGNIDAD_JUNTAS_PARROQUIALES,
    tipoParroquiaPorDignidad,
} from "./websterHelpers";

export const WebsterBusquedaForm = ({ form }) => {
    const { dignidades } = useDignidadStore();
    const { cantones, parroquias, zonas } = useJurisdiccionStore();
    const {
        isLoading,
        startLoadTotalDeVotos,
        startLoadTotalActasIngresadas,
        startLoadTotalJuntas,
        startLoadResultadosWebster,
    } = useResultadoStore();

    const esJuntaParroquial =
        Number(form.values.dignidad_id) === DIGNIDAD_JUNTAS_PARROQUIALES;
    const tipoParroquia = tipoParroquiaPorDignidad(form.values.dignidad_id);
    const parroquiasDelDistrito = parroquias.filter(
        (parroquia) => !tipoParroquia || parroquia.tipo === tipoParroquia
    );

    const handleSubmit = (values) => {
        startLoadTotalDeVotos(values);
        startLoadTotalActasIngresadas(values);
        startLoadTotalJuntas(values);
        startLoadResultadosWebster(values);
    };

    return (
        <Box component="form" onSubmit={form.onSubmit(handleSubmit)}>
            <Stack>
                <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }}>
                    <Select
                        label="Dignidad"
                        placeholder="Seleccione una Dignidad"
                        withAsterisk
                        searchable
                        allowDeselect={false}
                        nothingFoundMessage="No options"
                        {...form.getInputProps("dignidad_id")}
                        data={dignidades.map((dignidad) => ({
                            label: dignidad.nombre_dignidad,
                            value: dignidad.id.toString(),
                        }))}
                    />
                    <Select
                        label="Cantón"
                        placeholder="Seleccione un cantón"
                        withAsterisk
                        searchable
                        clearable
                        nothingFoundMessage="No options"
                        {...form.getInputProps("canton_id")}
                        data={cantones.map((canton) => ({
                            label: canton.nombre_canton,
                            value: canton.id.toString(),
                        }))}
                    />
                    <Select
                        label={
                            tipoParroquia === "U"
                                ? "Parroquia urbana"
                                : tipoParroquia === "R"
                                ? "Parroquia rural"
                                : "Parroquia"
                        }
                        placeholder={
                            esJuntaParroquial
                                ? "Seleccione la parroquia"
                                : "Todas las parroquias"
                        }
                        withAsterisk={esJuntaParroquial}
                        searchable
                        clearable
                        nothingFoundMessage="Sin parroquias para esta dignidad"
                        {...form.getInputProps("parroquia_id")}
                        data={parroquiasDelDistrito.map((parroquia) => ({
                            label: parroquia.nombre_parroquia,
                            value: parroquia.id.toString(),
                        }))}
                    />
                    <Select
                        label="Zona"
                        placeholder="Todas las zonas"
                        searchable
                        clearable
                        nothingFoundMessage="No options"
                        {...form.getInputProps("zona_id")}
                        data={zonas.map((zona) => ({
                            label: zona.nombre_zona,
                            value: zona.id.toString(),
                        }))}
                    />
                </SimpleGrid>
                <SimpleGrid cols={{ base: 1, sm: 2 }}>
                    <Select
                        label="Actas Cuadradas"
                        placeholder="¿Filtrar actas cuadradas?"
                        nothingFoundMessage="No options"
                        {...form.getInputProps("cuadrada")}
                        data={[
                            { label: "TODAS", value: "" },
                            { label: "Si", value: "1" },
                            { label: "No", value: "0" },
                        ]}
                    />
                    <Select
                        label="Actas Legibles"
                        placeholder="¿Filtrar actas legibles?"
                        nothingFoundMessage="No options"
                        {...form.getInputProps("legible")}
                        data={[
                            { label: "TODAS", value: "" },
                            { label: "Si", value: "1" },
                            { label: "No", value: "0" },
                        ]}
                    />
                </SimpleGrid>
                <BtnSubmit IconSection={IconSearch} loading={isLoading}>
                    Realizar Búsqueda
                </BtnSubmit>
            </Stack>
        </Box>
    );
};
