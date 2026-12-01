// Utilidades de interfaz: crear elementos, avisos, confirmación y errores por campo.

// Crea un elemento. Los hijos de tipo texto se agregan como texto (nunca como HTML),
// así los datos que vienen de la API no pueden inyectar código en la página.
export function el(tag, attrs = {}, ...hijos) {
    const nodo = document.createElement(tag);
    for (const [clave, valor] of Object.entries(attrs)) {
        if (clave.startsWith("on") && typeof valor === "function") {
            nodo.addEventListener(clave.slice(2), valor);
        } else if (clave === "class") {
            nodo.className = valor;
        } else if (valor === true) {
            nodo.setAttribute(clave, "");
        } else if (valor !== false && valor != null) {
            nodo.setAttribute(clave, valor);
        }
    }
    for (const hijo of hijos.flat()) {
        if (hijo !== null && hijo !== undefined && hijo !== false) nodo.append(hijo);
    }
    return nodo;
}

// Aviso flotante (tipo: "ok" o "error")
export function mostrarToast(texto, tipo = "ok") {
    const contenedor = document.querySelector("#toasts");
    const toast = el("div", { class: `toast ${tipo}`, role: "status" }, texto);
    contenedor.append(toast);
    setTimeout(() => toast.remove(), 3500);
}

// Ventana de confirmación. Devuelve una promesa: true si acepta, false si cancela.
export function confirmar(mensaje, textoBoton = "Eliminar") {
    return new Promise((resolve) => {
        const dlg = document.querySelector("#dlg-confirmar");
        const aceptar = dlg.querySelector("#confirmar-ok");
        const cancelar = dlg.querySelector("#confirmar-cancelar");

        dlg.querySelector("#confirmar-texto").textContent = mensaje;
        aceptar.textContent = textoBoton;

        const terminar = (valor) => {
            dlg.onclose = null;
            dlg.close();
            resolve(valor);
        };
        aceptar.onclick = () => terminar(true);
        cancelar.onclick = () => terminar(false);
        dlg.onclose = () => resolve(false); // por si lo cierran con Esc o tocando afuera

        dlg.showModal();
    });
}

// ---------- Errores por campo ----------
// La API responde: { error: "...", errores: { campo: "mensaje", ... } }
// Cada mensaje se escribe en el <span data-error="campo"> que está debajo de su campo.

export function limpiarErrores(contenedor) {
    contenedor.querySelectorAll("[data-error]").forEach((span) => (span.textContent = ""));
    contenedor.querySelectorAll(".invalido").forEach((campo) => campo.classList.remove("invalido"));
}

export function mostrarErrores(contenedor, respuesta) {
    const errores = respuesta.data?.errores;
    const general = contenedor.querySelector('[data-error="general"]');

    if (errores) {
        for (const [campo, mensaje] of Object.entries(errores)) {
            const span = contenedor.querySelector(`[data-error="${campo}"]`);
            if (span) {
                span.textContent = mensaje;
                contenedor.querySelector(`[name="${campo}"]`)?.classList.add("invalido");
            } else if (general) {
                general.textContent = mensaje;
            }
        }
    } else if (general) {
        general.textContent = respuesta.data?.error ?? "Ocurrió un error inesperado";
    }
}
