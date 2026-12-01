// Página app.html: CRUD de álbumes (con sus canciones).
import { obtenerUsuario, cerrarSesion } from "../sesion.js";
import * as albumesApi from "../services/albumes.service.js";
import * as artistasApi from "../services/artistas.service.js";
import * as cancionesApi from "../services/canciones.service.js";
import { el, mostrarToast, confirmar, limpiarErrores, mostrarErrores } from "./ui.js";

const usuario = obtenerUsuario();
const esAdmin = usuario?.rol === "admin";

const $ = (selector) => document.querySelector(selector);
const grid = $("#grid");
const dlgDetalle = $("#dlg-detalle");
const dlgAlbum = $("#dlg-album");
const formAlbum = $("#form-album");
const bloqueArtista = $("#bloque-artista");

const estado = {
    artistas: [],
    albumEditando: null, // álbum que se está editando en el formulario (null = nuevo)
    albumAbierto: null,  // álbum que se muestra en el detalle
};

// =========================================================
// Portadas generadas (cuando el álbum no tiene imagen)
// =========================================================
function gradienteDe(texto) {
    let hash = 0;
    for (const letra of texto) hash = (hash * 31 + letra.charCodeAt(0)) % 360;
    return `linear-gradient(135deg, hsl(${hash} 70% 45%), hsl(${(hash + 55) % 360} 80% 32%))`;
}

function inicialesDe(titulo) {
    const limpio = titulo.replace(/[^\p{L}\p{N} ]/gu, "").trim();
    const letras = limpio.split(/\s+/).slice(0, 2).map((palabra) => palabra[0]).join("");
    return (letras || "♪").toUpperCase();
}

function portada(album, clase = "") {
    const caja = el("div", { class: `portada ${clase}`.trim(), style: `background:${gradienteDe(album.titulo)}` },
        el("span", {}, inicialesDe(album.titulo)));

    if (album.portada_url) {
        const img = el("img", { src: album.portada_url, alt: `Portada de ${album.titulo}`, loading: "lazy" });
        img.addEventListener("error", () => img.remove()); // si falla, queda la portada generada
        caja.append(img);
    }
    return caja;
}

// =========================================================
// Lista de álbumes
// =========================================================
function crearCard(album) {
    return el("button", { class: "card", type: "button", onclick: () => abrirDetalle(album.id) },
        portada(album),
        el("div", { class: "card-info" },
            el("h3", { title: album.titulo }, album.titulo),
            el("p", { class: "artista" }, album.artista),
            el("p", { class: "meta" },
                `${album.anio} · ${album.genero ?? "Sin género"} · ${album.total_canciones} canciones`)));
}

function pintarGrid(albumes) {
    $("#contador").textContent = `${albumes.length} ${albumes.length === 1 ? "álbum" : "álbumes"}`;
    grid.replaceChildren(...albumes.map(crearCard));
    $("#vacio").hidden = albumes.length > 0;
}

async function cargarAlbumes() {
    const resp = await albumesApi.listar({
        q: $("#buscar").value.trim(),
        artista_id: $("#filtro-artista").value,
    });
    if (!resp.ok) {
        mostrarToast(resp.data?.error ?? "No se pudieron cargar los álbumes", "error");
        return;
    }
    pintarGrid(resp.data);
}

async function cargarArtistas() {
    const resp = await artistasApi.listar();
    if (!resp.ok) {
        mostrarToast(resp.data?.error ?? "No se pudieron cargar los artistas", "error");
        return;
    }
    estado.artistas = resp.data;
    poblarSelects();
}

function poblarSelects(artistaSeleccionado = "") {
    const opciones = () => estado.artistas.map((a) => el("option", { value: a.id }, a.nombre));

    const filtro = $("#filtro-artista");
    const valorFiltro = filtro.value;
    filtro.replaceChildren(el("option", { value: "" }, "Todos los artistas"), ...opciones());
    filtro.value = valorFiltro;

    const select = formAlbum.elements.artista_id;
    select.replaceChildren(el("option", { value: "" }, "Elige un artista…"), ...opciones());
    select.value = artistaSeleccionado;
}

// =========================================================
// Detalle del álbum (GET /albumes/:id) + canciones
// =========================================================
async function abrirDetalle(id) {
    const resp = await albumesApi.obtener(id);
    if (!resp.ok) {
        mostrarToast(resp.data?.error ?? "No se pudo abrir el álbum", "error");
        return;
    }
    estado.albumAbierto = resp.data;
    pintarDetalle();
    if (!dlgDetalle.open) dlgDetalle.showModal();
}

async function refrescarDetalle(id) {
    const resp = await albumesApi.obtener(id);
    if (resp.ok) {
        estado.albumAbierto = resp.data;
        pintarDetalle();
    }
}

function pintarDetalle() {
    const album = estado.albumAbierto;

    $("#detalle-contenido").replaceChildren(
        el("button", { class: "icono cerrar", type: "button", "aria-label": "Cerrar", onclick: () => dlgDetalle.close() }, "✕"),

        el("div", { class: "detalle-cabecera" },
            portada(album, "grande"),
            el("div", { class: "detalle-datos" },
                el("p", { class: "etiqueta" }, "Álbum"),
                el("h2", {}, album.titulo),
                el("p", { class: "artista" }, album.artista),
                el("p", { class: "meta" },
                    `${album.anio} · ${album.genero ?? "Sin género"} · ${album.canciones.length} canciones`),
                el("div", { class: "acciones" },
                    el("button", { class: "btn secundario", type: "button", onclick: () => abrirFormulario(album) }, "Editar"),
                    esAdmin && el("button", { class: "btn peligro", type: "button", onclick: () => eliminarAlbum(album) }, "Eliminar")))),

        bloquePortada(album),
        bloqueCanciones(album));
}

// Cambiar solo la portada -> PATCH /albumes/:id
function bloquePortada(album) {
    const input = el("input", { type: "text", name: "portada_url", placeholder: "https://… (URL de la imagen)", value: album.portada_url ?? "" });
    const contenedor = el("div", { class: "bloque" },
        el("h3", {}, "Portada"),
        el("div", { class: "fila-form" }, input,
            el("button", { class: "btn secundario", type: "button", onclick: guardarPortada }, "Guardar")),
        el("span", { class: "error", "data-error": "portada_url" }),
        el("span", { class: "error", "data-error": "general" }));

    async function guardarPortada() {
        limpiarErrores(contenedor);
        const resp = await albumesApi.actualizar(album.id, { portada_url: input.value.trim() });
        if (!resp.ok) return mostrarErrores(contenedor, resp);
        mostrarToast("Portada actualizada");
        await refrescarDetalle(album.id);
        cargarAlbumes();
    }
    return contenedor;
}

function bloqueCanciones(album) {
    const lista = el("ol", { class: "canciones" },
        album.canciones.length === 0
            ? el("li", { class: "sin-canciones" }, "Este álbum todavía no tiene canciones.")
            : album.canciones.map((c) => filaCancion(album, c)));

    return el("div", { class: "bloque" },
        el("h3", {}, "Canciones"),
        lista,
        formNuevaCancion(album));
}

// Una fila de la lista; se puede editar el título (PATCH) o borrar (DELETE, admin)
function filaCancion(album, cancion) {
    const fila = el("li", { class: "cancion" });

    function mostrar() {
        fila.replaceChildren(
            el("span", { class: "num" }, String(cancion.numero)),
            el("span", { class: "nombre" }, cancion.titulo),
            el("div", { class: "fila-acciones" },
                el("button", { class: "icono", type: "button", title: "Editar título", "aria-label": `Editar ${cancion.titulo}`, onclick: editar }, "✎"),
                esAdmin && el("button", { class: "icono", type: "button", title: "Eliminar", "aria-label": `Eliminar ${cancion.titulo}`, onclick: borrar }, "🗑")));
    }

    function editar() {
        const input = el("input", { type: "text", value: cancion.titulo, maxlength: 150, "aria-label": "Título de la canción" });
        const error = el("span", { class: "error" });
        input.addEventListener("keydown", (e) => {
            if (e.key === "Enter") guardar();
            if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); mostrar(); }
        });

        fila.replaceChildren(
            el("span", { class: "num" }, String(cancion.numero)),
            el("div", { class: "edicion" }, input, error),
            el("div", { class: "fila-acciones" },
                el("button", { class: "icono", type: "button", title: "Guardar", onclick: guardar }, "✔"),
                el("button", { class: "icono", type: "button", title: "Cancelar", onclick: mostrar }, "✕")));
        input.focus();

        async function guardar() {
            const resp = await cancionesApi.actualizar(cancion.id, { titulo: input.value.trim() });
            if (!resp.ok) {
                error.textContent = resp.data?.errores?.titulo ?? resp.data?.error ?? "No se pudo guardar";
                return;
            }
            mostrarToast("Canción actualizada");
            await refrescarDetalle(album.id);
        }
    }

    async function borrar() {
        if (!(await confirmar(`¿Eliminar «${cancion.titulo}»?`))) return;
        const resp = await cancionesApi.eliminar(cancion.id);
        if (!resp.ok) return mostrarToast(resp.data?.error ?? "No se pudo eliminar", "error");
        mostrarToast("Canción eliminada");
        await refrescarDetalle(album.id);
        cargarAlbumes();
    }

    mostrar();
    return fila;
}

// Añadir una canción -> POST /canciones
function formNuevaCancion(album) {
    const siguiente = Math.max(0, ...album.canciones.map((c) => c.numero)) + 1;
    const inputNumero = el("input", { type: "number", name: "numero", min: 1, max: 99, value: siguiente, "aria-label": "Número de pista" });
    const inputTitulo = el("input", { type: "text", name: "titulo", placeholder: "Título de la nueva canción", maxlength: 150, "aria-label": "Título" });

    const form = el("form", { class: "nueva-cancion", novalidate: true },
        el("div", { class: "fila-form" }, inputNumero, inputTitulo,
            el("button", { class: "btn secundario", type: "submit" }, "Añadir")),
        el("span", { class: "error", "data-error": "numero" }),
        el("span", { class: "error", "data-error": "titulo" }),
        el("span", { class: "error", "data-error": "album_id" }),
        el("span", { class: "error", "data-error": "general" }));

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        limpiarErrores(form);

        const resp = await cancionesApi.crear({
            album_id: album.id,
            numero: inputNumero.value === "" ? "" : Number(inputNumero.value),
            titulo: inputTitulo.value.trim(),
        });
        if (!resp.ok) return mostrarErrores(form, resp);

        mostrarToast("Canción añadida");
        await refrescarDetalle(album.id);
        cargarAlbumes();
        dlgDetalle.querySelector('.nueva-cancion input[name="titulo"]')?.focus();
    });
    return form;
}

async function eliminarAlbum(album) {
    if (!(await confirmar(`¿Eliminar «${album.titulo}»? También se borrarán sus canciones.`))) return;

    const resp = await albumesApi.eliminar(album.id);
    if (!resp.ok) return mostrarToast(resp.data?.error ?? "No se pudo eliminar el álbum", "error");

    dlgDetalle.close();
    mostrarToast("Álbum eliminado");
    cargarAlbumes();
}

// =========================================================
// Formulario crear / editar álbum (POST y PUT)
// =========================================================
function abrirFormulario(album = null) {
    estado.albumEditando = album;
    formAlbum.reset();
    limpiarErrores(formAlbum);
    bloqueArtista.hidden = true;

    $("#titulo-form").textContent = album ? "Editar álbum" : "Nuevo álbum";
    $("#btn-guardar-album").textContent = album ? "Guardar cambios" : "Crear álbum";
    poblarSelects(album?.artista_id ?? "");

    if (album) {
        formAlbum.elements.titulo.value = album.titulo;
        formAlbum.elements.anio.value = album.anio;
        formAlbum.elements.genero.value = album.genero ?? "";
        formAlbum.elements.portada_url.value = album.portada_url ?? "";
    }
    dlgAlbum.showModal();
}

async function enviarFormulario(e) {
    e.preventDefault();
    limpiarErrores(formAlbum);

    const campos = formAlbum.elements;
    const datos = {
        artista_id: campos.artista_id.value === "" ? "" : Number(campos.artista_id.value),
        titulo: campos.titulo.value.trim(),
        anio: campos.anio.value === "" ? "" : Number(campos.anio.value),
        genero: campos.genero.value.trim(),
        portada_url: campos.portada_url.value.trim(),
    };

    const boton = $("#btn-guardar-album");
    boton.disabled = true;

    const editando = estado.albumEditando;
    const resp = editando
        ? await albumesApi.reemplazar(editando.id, datos)   // PUT
        : await albumesApi.crear(datos);                    // POST
    boton.disabled = false;

    if (!resp.ok) return mostrarErrores(formAlbum, resp);

    dlgAlbum.close();
    mostrarToast(editando ? "Álbum actualizado" : "Álbum creado");
    await cargarAlbumes();

    if (editando) {
        if (dlgDetalle.open) await refrescarDetalle(editando.id);
    } else {
        abrirDetalle(resp.data.id); // abrir el álbum nuevo para agregarle canciones
    }
}

// Crear un artista nuevo sin salir del formulario -> POST /artistas
async function crearArtista() {
    limpiarErrores(bloqueArtista);

    const resp = await artistasApi.crear({
        nombre: bloqueArtista.querySelector('[name="nombre"]').value.trim(),
        pais: bloqueArtista.querySelector('[name="pais"]').value.trim(),
    });
    if (!resp.ok) return mostrarErrores(bloqueArtista, resp);

    await cargarArtistas();
    formAlbum.elements.artista_id.value = resp.data.id;
    bloqueArtista.querySelectorAll("input").forEach((input) => (input.value = ""));
    bloqueArtista.hidden = true;
    mostrarToast("Artista creado");
}

// =========================================================
// Eventos generales
// =========================================================
function conectarEventos() {
    $("#btn-salir").addEventListener("click", cerrarSesion);
    $("#btn-nuevo").addEventListener("click", () => abrirFormulario());
    $("#filtro-artista").addEventListener("change", cargarAlbumes);

    let espera;
    $("#buscar").addEventListener("input", () => {
        clearTimeout(espera);
        espera = setTimeout(cargarAlbumes, 300);
    });

    formAlbum.addEventListener("submit", enviarFormulario);
    $("#btn-nuevo-artista").addEventListener("click", () => {
        bloqueArtista.hidden = !bloqueArtista.hidden;
    });
    $("#btn-crear-artista").addEventListener("click", crearArtista);
    bloqueArtista.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); crearArtista(); }
    });

    // Cerrar los modales con el botón ✕ / Cancelar o tocando el fondo
    document.querySelectorAll("dialog").forEach((dlg) => {
        dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
        dlg.querySelectorAll("[data-cerrar]").forEach((boton) =>
            boton.addEventListener("click", () => dlg.close()));
    });
}

async function iniciar() {
    const badge = $("#rol-badge");
    badge.textContent = esAdmin ? "Admin" : "Usuario";
    badge.classList.toggle("admin", esAdmin);

    conectarEventos();
    await cargarArtistas();
    await cargarAlbumes();
}

// Sin sesión válida -> volver al login
if (!usuario) {
    window.location.href = "index.html";
} else {
    iniciar();
}
