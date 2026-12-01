import { peticion } from "./api.js";

export const listar = () => peticion("/artistas");

export const crear = (datos) =>
    peticion("/artistas", { metodo: "POST", body: datos, auth: true });
