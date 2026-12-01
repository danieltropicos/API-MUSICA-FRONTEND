import { peticion } from "./api.js";

export const crear = (datos) =>
    peticion("/canciones", { metodo: "POST", body: datos, auth: true });

export const actualizar = (id, datos) =>
    peticion(`/canciones/${id}`, { metodo: "PATCH", body: datos, auth: true });

// solo admin
export const eliminar = (id) =>
    peticion(`/canciones/${id}`, { metodo: "DELETE", auth: true });
