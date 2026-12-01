// Página index.html: iniciar sesión y registrarse.
import { haySesion, guardarToken } from "../sesion.js";
import * as auth from "../services/auth.service.js";
import { limpiarErrores, mostrarErrores } from "./ui.js";

// Si ya hay sesión, ir directo a la app
if (haySesion()) {
    window.location.href = "app.html";
}

const $ = (selector) => document.querySelector(selector);
const formLogin = $("#form-login");
const formRegistro = $("#form-registro");
const tabLogin = $("#tab-login");
const tabRegistro = $("#tab-registro");
const aviso = $("#aviso");

function mostrarAviso(texto, tipo = "info") {
    aviso.textContent = texto;
    aviso.className = `aviso ${tipo}`;
    aviso.hidden = false;
}

function mostrarPestana(cual) {
    const esLogin = cual === "login";
    formLogin.hidden = !esLogin;
    formRegistro.hidden = esLogin;
    tabLogin.classList.toggle("activa", esLogin);
    tabRegistro.classList.toggle("activa", !esLogin);
    tabLogin.setAttribute("aria-selected", String(esLogin));
    tabRegistro.setAttribute("aria-selected", String(!esLogin));
    limpiarErrores(formLogin);
    limpiarErrores(formRegistro);
    aviso.hidden = true;
}

tabLogin.addEventListener("click", () => mostrarPestana("login"));
tabRegistro.addEventListener("click", () => mostrarPestana("registro"));

// ---------- Iniciar sesión ----------
formLogin.addEventListener("submit", async (e) => {
    e.preventDefault();
    limpiarErrores(formLogin);
    aviso.hidden = true;

    const boton = formLogin.querySelector("button[type=submit]");
    boton.disabled = true;

    const resp = await auth.login(
        formLogin.elements.email.value.trim(),
        formLogin.elements.password.value
    );
    boton.disabled = false;

    if (!resp.ok) return mostrarErrores(formLogin, resp);

    guardarToken(resp.data.token);
    window.location.href = "app.html";
});

// ---------- Registrarse ----------
formRegistro.addEventListener("submit", async (e) => {
    e.preventDefault();
    limpiarErrores(formRegistro);

    const boton = formRegistro.querySelector("button[type=submit]");
    boton.disabled = true;

    const email = formRegistro.elements.email.value.trim();
    const resp = await auth.registro(email, formRegistro.elements.password.value);
    boton.disabled = false;

    if (!resp.ok) return mostrarErrores(formRegistro, resp);

    // Cuenta creada: pasar a iniciar sesión con el correo ya escrito
    formRegistro.reset();
    mostrarPestana("login");
    formLogin.elements.email.value = email;
    formLogin.elements.password.focus();
    mostrarAviso("Cuenta creada. Ahora inicia sesión.", "ok");
});

// Si el token venció, la API nos manda aquí con ?expirada=1
if (new URLSearchParams(window.location.search).get("expirada")) {
    mostrarAviso("Tu sesión expiró. Inicia sesión de nuevo.");
}
