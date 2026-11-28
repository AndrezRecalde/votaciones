import { useEffect } from "react";
import { Card } from "@mantine/core";
import { useForm } from "@mantine/form";
import {
    useDignidadStore,
    useJurisdiccionStore,
    useResultadoStore,
} from "../../../hooks";
import { WebsterBusquedaForm } from "../../../components";
import {
    DIGNIDAD_JUNTAS_PARROQUIALES,
    tipoParroquiaPorDignidad,
} from "./websterHelpers";

const filtroActa = (valor) =>
    valor === "" || valor === null || valor === undefined ? null : Number(valor);

export const WebsterBusqueda = ({ dig }) => {
    const usuario = JSON.parse(localStorage.getItem("service_user")) || {};

    const { startLoadDignidades, startClearDignidades } = useDignidadStore();
    const { parroquias, startLoadCantones, startLoadParroquias, startLoadZonas } =
        useJurisdiccionStore();
    const { startClearResultados } = useResultadoStore();

    const form = useForm({
        initialValues: {
            dignidad_id: dig.toString(),
            canton_id: null,
            parroquia_id: null,
            zona_id: null,
            cuadrada: "",
            legible: "",
        },
        validate: {
            dignidad_id: (value) => (value ? null : "Seleccione una dignidad"),
            canton_id: (value) => (value ? null : "Seleccione un cantón"),
            parroquia_id: (value, values) =>
                Number(values.dignidad_id) === DIGNIDAD_JUNTAS_PARROQUIALES &&
                !value
                    ? "Seleccione la parroquia de la junta"
                    : null,
        },
        transformValues: (values) => ({
            dignidad_id: Number(values.dignidad_id) || null,
            provincia_id: usuario?.provincia_id ?? null,
            canton_id: Number(values.canton_id) || null,
            parroquia_id: Number(values.parroquia_id) || null,
            zona_id: Number(values.zona_id) || null,
            cuadrada: filtroActa(values.cuadrada),
            legible: filtroActa(values.legible),
        }),
    });

    const { dignidad_id, canton_id, parroquia_id } = form.values;

    useEffect(() => {
        startLoadDignidades({ activo: true, tipo: "W" });
        startLoadCantones({ provincia_id: usuario?.provincia_id });
        return () => {
            startClearDignidades();
        };
    }, []);

    useEffect(() => {
        startLoadParroquias({ canton_id });
        form.setFieldValue("parroquia_id", null);
    }, [canton_id]);

    useEffect(() => {
        startLoadZonas({ parroquia_id });
        form.setFieldValue("zona_id", null);
    }, [parroquia_id]);

    // Al cambiar de dignidad, los resultados mostrados ya no corresponden
    // y la parroquia elegida puede no pertenecer al nuevo distrito.
    useEffect(() => {
        startClearResultados();
        const tipo = tipoParroquiaPorDignidad(dignidad_id);
        const parroquia = parroquias.find(
            (p) => p.id.toString() === form.values.parroquia_id
        );
        if (parroquia && tipo && parroquia.tipo !== tipo) {
            form.setFieldValue("parroquia_id", null);
        }
    }, [dignidad_id]);

    return (
        <Card withBorder shadow="sm" radius="md" mt={20}>
            <WebsterBusquedaForm form={form} />
        </Card>
    );
};
