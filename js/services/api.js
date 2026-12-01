// Función base que usan todos los services para hacer fetch a la API.
// Siempre devuelve { ok, status, data } y nunca lanza errores,
// así las páginas solo tienen que revisar "ok".
import { API_URL } from "../config.js";
import { obtenerToken, borrarToken } from "../sesion.js";

export async function peticion(ruta, { metodo = "GET", body, auth = false } = {}) {
    const headers = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (auth) headers["Authorization"] = `Bearer ${obtenerToken()}`;

    let respuesta;
    try {
        respuesta = await fetch(`${API_URL}${ruta}`, {
            method: metodo,
            headers,
            body: body !== undefined ? JSON.stringify(body) : undefined,
        });
    } catch {
        return { ok: false, status: 0, data: { error: "No se pudo conectar con el servidor" } };
    }

    // Token vencido o inválido: cerrar sesión y volver al login
    if (auth && respuesta.status === 401) {
        borrarToken();
        window.location.href = "index.html?expirada=1";
    }

    const data = respuesta.status === 204 ? null : await respuesta.json().catch(() => null);
    return { ok: respuesta.ok, status: respuesta.status, data };
}
