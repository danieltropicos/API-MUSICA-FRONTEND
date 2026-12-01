import { peticion } from "./api.js";

// GET /albumes  (filtros opcionales: q y artista_id)
export function listar({ q, artista_id } = {}) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (artista_id) params.set("artista_id", artista_id);
    const query = params.toString();
    return peticion(`/albumes${query ? "?" + query : ""}`);
}

// GET /albumes/:id  (incluye las canciones)
export const obtener = (id) => peticion(`/albumes/${id}`);

// POST /albumes
export const crear = (datos) =>
    peticion("/albumes", { metodo: "POST", body: datos, auth: true });

// PUT /albumes/:id  (reemplaza todos los campos)
export const reemplazar = (id, datos) =>
    peticion(`/albumes/${id}`, { metodo: "PUT", body: datos, auth: true });

// PATCH /albumes/:id  (solo los campos enviados)
export const actualizar = (id, datos) =>
    peticion(`/albumes/${id}`, { metodo: "PATCH", body: datos, auth: true });

// DELETE /albumes/:id  (solo admin)
export const eliminar = (id) =>
    peticion(`/albumes/${id}`, { metodo: "DELETE", auth: true });
