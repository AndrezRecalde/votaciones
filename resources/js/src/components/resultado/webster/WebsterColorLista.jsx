import { Box } from "@mantine/core";

export const WebsterColorLista = ({ color }) => (
    <Box
        w={12}
        h={12}
        style={{ borderRadius: 3, background: color, flexShrink: 0 }}
    />
);
