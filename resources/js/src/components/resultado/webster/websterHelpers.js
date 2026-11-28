/* Distrito de cada dignidad pluripersonal:
   concejales urbanos -> parroquias urbanas del cantón,
   concejales rurales -> parroquias rurales del cantón,
   juntas parroquiales -> una parroquia rural. */
export const DIGNIDAD_JUNTAS_PARROQUIALES = 8;

export const tipoParroquiaPorDignidad = (dignidad_id) => {
    const id = Number(dignidad_id);
    if (id === 6) return "U";
    if (id === 7 || id === DIGNIDAD_JUNTAS_PARROQUIALES) return "R";
    return null;
};

/* Fondo suave con el color de la lista (#RRGGBB -> #RRGGBB33). */
export const tinte = (color, alpha = "33") =>
    /^#[0-9a-f]{6}$/i.test(color ?? "") ? `${color}${alpha}` : undefined;
