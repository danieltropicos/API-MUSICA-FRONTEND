import { peticion } from "./api.js";

export const login = (email, password) =>
    peticion("/auth/login", { metodo: "POST", body: { email, password } });

export const registro = (email, password) =>
    peticion("/auth/registro", { metodo: "POST", body: { email, password } });
