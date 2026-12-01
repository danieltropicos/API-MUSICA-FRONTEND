//Sesion actual
const CLAVE = "token";

export const guardarToken = (token) => localStorage.setItem(CLAVE, token);
export const obtenerToken = () => localStorage.getItem(CLAVE);
export const borrarToken = () => localStorage.removeItem(CLAVE);

// Lee el id y el rol que van dentro del token (solo para ajustar la interfaz;
// quien valida de verdad el token y el rol es la API).
// Devuelve null si no hay token, si está dañado o si ya venció.
export function obtenerUsuario() {
    const token = obtenerToken();
    if (!token) return null;

    try {
        const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
        const datos = JSON.parse(atob(base64));

        if (datos.exp && datos.exp * 1000 < Date.now()) {
            borrarToken();
            return null;
        }
        return datos; // { id, rol, iat, exp }
    } catch {
        borrarToken();
        return null;
    }
}

export const haySesion = () => obtenerUsuario() !== null;

export function cerrarSesion() {
    borrarToken();
    window.location.href = "index.html";
}
