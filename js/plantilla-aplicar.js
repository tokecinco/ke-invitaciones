import { db } from "./firebase.js";
import { doc, getDoc }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { buscarFuente, cargarFuente } from "./fuentes.js?v=4";
import { PATRONES, MARCOS, DECOS, DIVISORES, SEPARADORES, CUENTAS, MARCOS_FOTO, ICONOS_PORTADA_SVG } from "./opciones-plantillas.js?v=10";

["css/efectos.css?v=5", "css/efectos-2.css", "css/efectos-3.css?v=11", "css/tamanos.css?v=6", "css/divisores.css?v=2", "css/marcos-foto.css?v=2", "css/iconos-portada.css?v=1", "css/cuenta-estilos.css?v=1", "css/separadores.css?v=3"].forEach((href) => {
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = href;
  document.head.appendChild(l);
});

const SECCIONES = {
  portada: "portada",
  mensaje: "mensaje",
  cuenta: "cuenta",
  lugar: "fecha-hora",
  info: "sec-info",
  galeria: "sec-galeria",
  rsvp: "form-rsvp",
  compartir: "btn-compartir"
};

const VALIDOS = (lista) => lista.map((o) => o[0]).filter(Boolean);
const PATRONES_OK = VALIDOS(PATRONES);
const MARCOS_OK = VALIDOS(MARCOS);
const DECOS_OK = VALIDOS(DECOS);
const DIVISORES_OK = VALIDOS(DIVISORES);
const SEPARADORES_OK = VALIDOS(SEPARADORES);
const CUENTAS_OK = VALIDOS(CUENTAS);
const MARCOS_FOTO_OK = VALIDOS(MARCOS_FOTO);
const EFECTOS = { titulos: "ef-titulos", botones: "ef-botones", cuenta: "ef-cuenta" };
const TAMANOS = ["titulo", "secciones", "tipo", "bienvenida", "mensaje", "cuenta", "info", "boton", "divisor"];
const SUBTITULO_GRUPOS = ["secciones", "tipo", "bienvenida", "cuenta"];

const esColor = (c) => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c);
const imgSegura = (u) => typeof u === "string" && (/^data:image\//i.test(u) || /^https:\/\//i.test(u));
const idInvitacion = new URLSearchParams(location.search).get("i");

function brilloColor(hex) {
  if (!esColor(hex)) return 0;
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function esOscuro(hex) {
  return esColor(hex) && brilloColor(hex) < 140;
}

function fuente(estilo, variable, valor, rol, pesoElegido) {
  const f = buscarFuente(valor);
  if (f) {
    estilo.setProperty(variable, f.css);
    cargarFuente(f);
  }
  const pesoValido = ["400", "500", "700"].includes(String(pesoElegido)) ? String(pesoElegido) : "";
  const pesoFinal = pesoValido || (f && f.peso ? String(f.peso) : "");
  if (rol && pesoFinal) {
    estilo.setProperty("--p-" + rol, pesoFinal);
    document.body.classList.add("peso-" + rol);
  }
}

function aplicarCierreFondo(estilo, img, opRaw, modo) {
  const opNum = opRaw != null && opRaw !== "" ? Number(opRaw) : 35;
  const opVal = Number.isFinite(opNum) ? Math.min(100, Math.max(0, opNum)) : 35;
  estilo.setProperty("--cierre-bg-img", 'url("' + img + '")');
  estilo.setProperty("--cierre-bg-op", String(opVal / 100));
  document.body.classList.add("con-cierre-bg");
  if (modo === "normal") document.body.classList.add("cierre-bg-normal");
}

async function aplicar() {
  if (!idInvitacion) return;
  try {
    const inv = await getDoc(doc(db, "invitations", idInvitacion));
    if (!inv.exists()) return;
    const invData = inv.data();
    const estilo = document.body.style;
    const fotosInv = Array.isArray(invData.photos) ? invData.photos.filter(imgSegura) : [];
    const usaPortadaEnCierre = invData.cierreUseCover === true;

    if (usaPortadaEnCierre && fotosInv[0]) {
      aplicarCierreFondo(estilo, fotosInv[0], invData.cierreCoverOpacity, "normal");
    }

    const plantillaId = invData.template;
    if (!plantillaId) return;

    const t = await getDoc(doc(db, "templates", plantillaId));
    if (!t.exists()) return;
    const x = t.data();

    const c = x.colors || {};
    if (esColor(c.fondo)) {
      estilo.setProperty("--fondo", c.fondo);
      if (esOscuro(c.fondo)) document.body.classList.add("tema-oscuro");
    }
    if (esColor(c.texto)) estilo.setProperty("--texto", c.texto);
    if (esColor(c.acento)) {
      estilo.setProperty("--acento", c.acento);
      if (brilloColor(c.acento) >= 168) {
        document.body.classList.add("acento-claro");
        const txtOsc = esColor(c.fondo) && esOscuro(c.fondo) ? c.fondo : "#1a1a1a";
        estilo.setProperty("--btn-texto", txtOsc);
      }
    }
    if (esColor(c.suave)) estilo.setProperty("--suave", c.suave);

    if (imgSegura(x.sobreBgImage)) {
      const opSobre = x.sobreBgOpacity != null && x.sobreBgOpacity !== "" ? Number(x.sobreBgOpacity) : 55;
      const opVal = Number.isFinite(opSobre) ? Math.min(100, Math.max(0, opSobre)) : 55;
      estilo.setProperty("--sobre-bg-img", 'url("' + x.sobreBgImage + '")');
      estilo.setProperty("--sobre-bg-op", String(opVal / 100));
      document.body.classList.add("con-sobre-bg");
      if (x.sobreBgMode === "normal") document.body.classList.add("sobre-bg-normal");
    }

    const usaMuestraPortada = !fotosInv.length &&
      imgSegura(x.sampleImage) &&
      x.sampleHasText !== true &&
      (invData.useTemplateCover === true || x.sampleAsCover === true);

    if (usaPortadaEnCierre && !fotosInv[0] && usaMuestraPortada) {
      aplicarCierreFondo(estilo, x.sampleImage, invData.cierreCoverOpacity, "normal");
    } else if (!(usaPortadaEnCierre && fotosInv[0]) && imgSegura(x.cierreBgImage)) {
      aplicarCierreFondo(estilo, x.cierreBgImage, x.cierreBgOpacity, x.cierreBgMode);
    }

    const f = x.fonts || {};
    const w = x.fontWeights || {};
    const fTit = f.titulo || x.font;
    const fSec = f.secciones || f.titulo || x.font;
    if (typeof fTit === "string" && /cursive/i.test(fTit)) {
      document.body.classList.add("titulo-cursiva");
    }
    if (typeof fSec === "string" && /cursive/i.test(fSec)) {
      document.body.classList.add("secciones-cursiva");
    }
    fuente(estilo, "--fuente", x.font, null, null);
    fuente(estilo, "--f-titulo", fTit, "titulo", w.titulo);
    fuente(estilo, "--f-secciones", fSec, "secciones", f.secciones ? w.secciones : (w.secciones || w.titulo));
    fuente(estilo, "--f-texto", f.texto || x.font, "texto", w.texto);
    fuente(estilo, "--f-boton", f.boton || x.font, "boton", w.boton);
    const cuentaCss = f.cuenta || f.titulo || x.font;
    const cuentaPeso = w.cuenta || (!f.cuenta ? w.titulo : "");
    fuente(estilo, "--f-cuenta", cuentaCss, "cuenta", cuentaPeso);

    const tam = x.tamanos || {};
    TAMANOS.forEach((k) => {
      const raw = tam[k] != null
        ? tam[k]
        : (SUBTITULO_GRUPOS.includes(k) ? tam.subtitulo : (k === "mensaje" ? tam.info : undefined));
      const n = Number(raw);
      if (Number.isFinite(n) && n >= 50 && n <= 200 && n !== 100) {
        estilo.setProperty("--z-" + k, String(n / 100));
        document.body.classList.add("z-" + k);
      }
    });

    if (PATRONES_OK.includes(x.patron)) document.body.classList.add("patron-" + x.patron);
    if (MARCOS_OK.includes(x.marco)) document.body.classList.add("marco-" + x.marco);
    if (MARCOS_FOTO_OK.includes(x.marcoFoto)) document.body.classList.add("con-mf", "mf-" + x.marcoFoto);
    if (x.iconoPortada === "ninguno") {
      document.body.classList.add("con-ip", "ip-ninguno");
    } else if (x.iconoPortada && ICONOS_PORTADA_SVG[x.iconoPortada]) {
      estilo.setProperty("--ip-svg", 'url("data:image/svg+xml,' + encodeURIComponent(ICONOS_PORTADA_SVG[x.iconoPortada]) + '")');
      document.body.classList.add("con-ip");
    }
    if (DECOS_OK.includes(x.deco)) document.body.classList.add("deco-" + x.deco);
    if (DIVISORES_OK.includes(x.divisor)) document.body.classList.add("con-divisor", "div-" + x.divisor);
    if (SEPARADORES_OK.includes(x.separador)) {
      document.body.classList.add("con-sep", "sep-" + x.separador);
      document.dispatchEvent(new CustomEvent("ke-sep-listo"));
    }
    if (CUENTAS_OK.includes(x.cuentaEstilo)) document.body.classList.add("cs-" + x.cuentaEstilo);
    if (Array.isArray(x.efectos)) {
      x.efectos.forEach((e) => {
        if (EFECTOS[e]) document.body.classList.add(EFECTOS[e]);
      });
    }

    if (Array.isArray(x.sections)) {
      Object.keys(SECCIONES).forEach((clave) => {
        if (clave === "portada") return;
        const el = document.getElementById(SECCIONES[clave]);
        const seccion = el ? el.closest("section") : null;
        if (seccion) seccion.style.display = x.sections.includes(clave) ? "" : "none";
      });
    }
  } catch (e) {
    console.error(e);
  }
}

aplicar();
