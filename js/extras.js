import { db } from "./firebase.js";
import { doc, getDoc }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const idInvitacion = new URLSearchParams(location.search).get("i");

["css/extras.css", "css/fondos.css?v=7", "css/paleta.css?v=6"].forEach((href) => {
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = href;
  document.head.appendChild(css);
});

const ICONOS = {
  reloj: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  imagen: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
  camisa: '<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>',
  regalo: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
  musica: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  hash: '<line x1="4" x2="20" y1="9" y2="9"/><line x1="4" x2="20" y1="15" y2="15"/><line x1="10" x2="8" y1="3" y2="21"/><line x1="16" x2="14" y1="3" y2="21"/>',
  corazon: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>'
};

function iconoDe(sec) {
  if (sec.id === "sec-info") return "info";
  if (sec.id === "sec-galeria") return "imagen";
  if (sec.id === "sec-dress") return "camisa";
  if (sec.id === "sec-regalo") return "regalo";
  if (sec.id === "sec-playlist") return "musica";
  if (sec.id === "sec-hashtag") return "hash";
  if (sec.querySelector("#cuenta")) return "reloj";
  if (sec.querySelector("#fecha-hora")) return "pin";
  if (sec.querySelector("#form-rsvp")) return "corazon";
  return null;
}

function decorar(sec) {
  if (!sec || sec.tagName !== "SECTION" || sec.classList.contains("portada")) return;
  if (sec.querySelector(":scope > .icono")) return;
  const h2 = sec.querySelector("h2");
  const clave = iconoDe(sec);
  if (!h2 || !clave) return;
  const d = document.createElement("div");
  d.className = "icono";
  d.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONOS[clave] + "</svg>";
  h2.insertAdjacentElement("beforebegin", d);
}

/* ===== Separaciones decorativas entre secciones ===== */
const PUNTOS_ONDA = [
  [7, -15, -18], [19, -21, -8], [32, -22, 4], [44, -18, 12],
  [57, -10, 10], [69, -6, 0], [82, -7.5, -10], [93, -13.5, -16]
];
const SVG_FLOR =
  '<svg viewBox="0 0 48 48"><g class="sp-hoja">' +
  '<ellipse cx="10" cy="28" rx="6" ry="3" transform="rotate(-30 10 28)"/>' +
  '<ellipse cx="38" cy="20" rx="6" ry="3" transform="rotate(-30 38 20)"/></g>' +
  '<g class="sp-suave">' +
  '<circle cx="24" cy="13" r="6"/><circle cx="34" cy="20" r="6"/><circle cx="30" cy="32" r="6"/>' +
  '<circle cx="18" cy="32" r="6"/><circle cx="14" cy="20" r="6"/></g>' +
  '<g class="sp-acento" opacity=".75">' +
  '<circle cx="24" cy="17" r="3.8"/><circle cx="30" cy="22" r="3.8"/><circle cx="28" cy="29" r="3.8"/>' +
  '<circle cx="20" cy="29" r="3.8"/><circle cx="18" cy="22" r="3.8"/></g>' +
  '<circle cx="24" cy="24" r="4.4" class="sp-centro"/><circle cx="24" cy="24" r="1.8" class="sp-polen"/></svg>';
const SVG_CAPULLO =
  '<svg viewBox="0 0 36 36">' +
  '<ellipse cx="11" cy="20" rx="6" ry="2.8" transform="rotate(-25 11 20)" class="sp-hoja"/>' +
  '<ellipse cx="25" cy="16" rx="6" ry="2.8" transform="rotate(-25 25 16)" class="sp-hoja2"/>' +
  '<circle cx="18" cy="18" r="5.5" class="sp-suave"/><circle cx="18" cy="18" r="2.6" class="sp-acento"/></svg>';
const SVG_RAMO =
  '<svg viewBox="0 0 220 68">' +
  '<g class="sp-hoja"><ellipse cx="42" cy="40" rx="14" ry="5" transform="rotate(-18 42 40)"/>' +
  '<ellipse cx="178" cy="40" rx="14" ry="5" transform="rotate(18 178 40)"/>' +
  '<ellipse cx="66" cy="28" rx="12" ry="4.5" transform="rotate(-32 66 28)"/>' +
  '<ellipse cx="154" cy="28" rx="12" ry="4.5" transform="rotate(32 154 28)"/></g>' +
  '<g class="sp-hoja2"><ellipse cx="52" cy="48" rx="11" ry="4" transform="rotate(12 52 48)"/>' +
  '<ellipse cx="168" cy="48" rx="11" ry="4" transform="rotate(-12 168 48)"/></g>' +
  '<g transform="translate(64 20) scale(.62)">' + SVG_FLOR.slice(24, -6) + '</g>' +
  '<g transform="translate(126 20) scale(.62)">' + SVG_FLOR.slice(24, -6) + '</g>' +
  '<g transform="translate(86 8) scale(.98)">' + SVG_FLOR.slice(24, -6) + '</g></svg>';
const SVG_OLIVO =
  '<svg viewBox="0 0 40 36">' +
  '<ellipse cx="14" cy="12" rx="7" ry="3.2" transform="rotate(-32 14 12)" class="sp-hoja"/>' +
  '<ellipse cx="26" cy="23" rx="7" ry="3.2" transform="rotate(-32 26 23)" class="sp-hoja2"/>' +
  '<circle cx="20" cy="18" r="2.6" class="sp-acento"/></svg>';
const SVG_MARIPOSA =
  '<svg viewBox="0 0 40 36">' +
  '<path d="M20 18C16 7 6 4 4 11 2 17 9 21 15 21 9 23 8 30 14 32 18 33 20 27 20 21Z" class="sp-acento"/>' +
  '<path d="M20 18C24 7 34 4 36 11 38 17 31 21 25 21 31 23 32 30 26 32 22 33 20 27 20 21Z" class="sp-suave"/>' +
  '<path d="M20 12v14M20 13q-3-5-5-6M20 13q3-5 5-6" class="sp-borde" stroke-width="1.3" stroke-linecap="round"/></svg>';
const SVG_ESTRELLA =
  '<svg viewBox="0 0 32 32">' +
  '<path d="M16 2 L19 13 L30 16 L19 19 L16 30 L13 19 L2 16 L13 13 Z" class="sp-acento"/>' +
  '<circle cx="26" cy="6" r="1.8" class="sp-suave"/></svg>';
const SVG_CORAZON =
  '<svg viewBox="0 0 32 32">' +
  '<path d="M16 26C6 18 6 9 11 7.5 13.5 6.8 15.2 8.2 16 10 16.8 8.2 18.5 6.8 21 7.5 26 9 26 18 16 26Z" class="sp-acento"/></svg>';
const SVG_PERLA =
  '<svg viewBox="0 0 18 18"><circle cx="9" cy="9" r="5" class="sp-perla"/></svg>';
const SVG_NUBE =
  '<svg viewBox="0 0 54 34">' +
  '<path d="M13 26h28a7 7 0 0 0 1-13.9A10 10 0 0 0 22.5 9a8 8 0 0 0-7.7 5.8A6 6 0 0 0 13 26Z" class="sp-nube" stroke="var(--acento)" stroke-opacity=".35" stroke-width="1.2"/></svg>';
const SVG_BANDERIN =
  '<svg viewBox="0 0 34 30">' +
  '<path d="M3 3 L31 3 L17 26 Z" class="sp-acento"/><path d="M8 3 L26 3 L17 18 Z" class="sp-suave" opacity=".55"/></svg>';
const SVG_ARTDECO =
  '<svg viewBox="0 0 80 28">' +
  '<path d="M40 2 L52 14 L40 26 L28 14 Z" class="sp-acento"/>' +
  '<path d="M40 7 L47 14 L40 21 L33 14 Z" class="sp-claro"/>' +
  '<path d="M14 14 L22 10 L22 18 Z M66 14 L58 10 L58 18 Z" class="sp-acento"/></svg>';

function sepActivo() {
  const c = Array.from(document.body.classList).find((k) => k.startsWith("sep-"));
  return c ? c.slice(4) : "";
}

function tieneOndaEn(sec, tipoSep) {
  if (tipoSep === "onda-artdeco" || tipoSep === "recto") return false;
  const cls = document.body.classList;
  if (cls.contains("fondo-franjas") || cls.contains("fondo-franjas-santo") ||
      cls.contains("fondo-banda-river") || cls.contains("fondo-franja-boca") ||
      cls.contains("fondo-retro-pro")) {
    return sec.id === "sec-galeria" || sec.id === "sec-cierre";
  }
  if (tipoSep) return true;
  if (sec.id === "sec-galeria" || sec.id === "sec-cierre") return true;
  const patron = Array.from(cls).find((k) => k.startsWith("patron-"));
  return !patron || patron === "patron-papel";
}

function crearSep(tipo, plana) {
  const wrap = document.createElement("div");
  wrap.className = "sep-deco" + (plana ? " sep-plana" : "");
  wrap.setAttribute("aria-hidden", "true");

  const addItem = (left, top, w, h, rot, html) => {
    const it = document.createElement("span");
    it.className = "sep-item";
    it.style.cssText = `left:${left}%;top:${top}px;width:${w}px;height:${h}px;transform:translate(-50%,-50%) rotate(${rot}deg)`;
    it.innerHTML = html;
    wrap.appendChild(it);
  };

  if (tipo === "onda-artdeco") {
    wrap.innerHTML =
      '<svg class="sep-guia" viewBox="0 0 1200 16" preserveAspectRatio="none">' +
      '<line x1="0" y1="6" x2="1200" y2="6" class="sp-borde" stroke-opacity=".5" stroke-width="1"/>' +
      '<line x1="0" y1="10" x2="1200" y2="10" class="sp-borde" stroke-opacity=".28" stroke-width="1"/></svg>';
    addItem(50, 0, 76, 28, 0, SVG_ARTDECO);
    return wrap;
  }

  const esTallo = ["onda-flores", "onda-olivo", "onda-mariposas"].includes(tipo);
  const guia = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  guia.setAttribute("class", "sep-guia");
  guia.setAttribute("viewBox", plana ? "0 0 1200 16" : "0 0 1200 32");
  guia.setAttribute("preserveAspectRatio", "none");

  const ruta = plana
    ? "M0 8 L1200 8"
    : (tipo === "arco-suave"
        ? "M0 32 Q600 0 1200 32"
        : (tipo === "pico" ? "M0 28 L600 2 L1200 28" : "M0 22 Q300 0 600 18 T1200 14"));
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  p.setAttribute("d", ruta);
  p.setAttribute("class", esTallo ? "sp-tallo" : "sp-borde");
  p.setAttribute("stroke-width", esTallo ? "2" : "1.4");
  if (tipo === "onda-nubes") p.setAttribute("stroke-dasharray", "5 6");
  if (!esTallo) p.setAttribute("stroke-opacity", ".48");
  guia.appendChild(p);
  wrap.appendChild(guia);

  if (tipo === "arco-suave" || tipo === "pico") return wrap;

  if (tipo === "onda-ramo") {
    addItem(50, plana ? 0 : -14, 210, 64, plana ? 0 : 2, SVG_RAMO);
    return wrap;
  }

  PUNTOS_ONDA.forEach(([x, y, rot], i) => {
    const ang = plana ? 0 : rot;
    if (tipo === "onda-flores") {
      if (i % 2 === 0) addItem(x, y, 44, 44, ang, SVG_FLOR);
      else addItem(x, y, 30, 30, ang, SVG_CAPULLO);
    } else if (tipo === "onda-olivo") {
      addItem(x, y, 36, 32, ang, SVG_OLIVO);
    } else if (tipo === "onda-mariposas") {
      if (i % 3 === 1) addItem(x, y - 3, 36, 32, rot * 0.6, SVG_MARIPOSA);
      else addItem(x, y, i % 2 === 0 ? 38 : 28, i % 2 === 0 ? 38 : 28, ang, i % 2 === 0 ? SVG_FLOR : SVG_CAPULLO);
    } else if (tipo === "onda-estrellas") {
      const tam = i % 2 === 0 ? 26 : 18;
      addItem(x, y, tam, tam, rot * 0.5, SVG_ESTRELLA);
    } else if (tipo === "onda-corazones") {
      if (i % 2 === 0) addItem(x, y, 24, 24, rot * 0.4, SVG_CORAZON);
      else addItem(x, y, 15, 15, 0, SVG_PERLA);
    } else if (tipo === "onda-nubes") {
      if (i % 2 === 0) addItem(x, y, 48, 30, 0, SVG_NUBE);
      else addItem(x, y, 20, 20, rot * 0.5, SVG_ESTRELLA);
    } else if (tipo === "onda-banderines") {
      addItem(x, y + 11, 30, 26, plana ? 0 : rot * 0.35, SVG_BANDERIN);
    }
  });
  return wrap;
}

const main = document.getElementById("invitacion");
let paletaPendiente = false;

function programarPaleta() {
  if (paletaPendiente) return;
  paletaPendiente = true;
  requestAnimationFrame(() => {
    paletaPendiente = false;
    aplicarPaletaSecciones();
  });
}

function ordenarSecciones() {
  if (!main) return;
  const rsvpForm = document.getElementById("form-rsvp");
  const secRsvp = rsvpForm ? rsvpForm.closest("section") : null;
  if (secRsvp && secRsvp.parentElement === main) {
    const antesRsvp = ["sec-dress", "sec-antojos", "sec-predicciones", "sec-regalo", "sec-playlist", "sec-espejo", "sec-fotocabina", "sec-hashtag"]
      .map((id) => document.getElementById(id))
      .filter((el) => el && el.parentElement === main);
    let ref = secRsvp;
    for (let i = antesRsvp.length - 1; i >= 0; i--) {
      const el = antesRsvp[i];
      if (el.nextElementSibling !== ref) main.insertBefore(el, ref);
      ref = el;
    }
  }

  const finRef = document.getElementById("sec-cierre") || document.getElementById("firma-ke");
  if (finRef && finRef.parentElement === main) {
    const despuesRsvp = ["sec-pase", "sec-libro"]
      .map((id) => document.getElementById(id))
      .filter((el) => el && el.parentElement === main);
    let ref = finRef;
    for (let i = despuesRsvp.length - 1; i >= 0; i--) {
      const el = despuesRsvp[i];
      if (el.nextElementSibling !== ref) main.insertBefore(el, ref);
      ref = el;
    }
  }
}

function aplicarPaletaSecciones() {
  if (!main) return;
  main.querySelectorAll(":scope > .sep-deco").forEach((e) => e.remove());
  ordenarSecciones();
  const visibles = Array.from(main.children).filter((s) =>
    s.tagName === "SECTION" &&
    !s.classList.contains("portada") &&
    !s.hidden &&
    s.style.display !== "none"
  );
  let paso = 0;
  let destacadas = 0;
  let prev = "";
  let primeraMarcada = false;
  const conContenido = [];

  visibles.forEach((sec) => {
    sec.classList.remove("sec-a", "sec-b", "sec-c", "sec-galeria", "sec-cierre", "sec-primera");
    if (!sec.textContent.trim() && !sec.querySelector("iframe, img, form, .cuenta, .timeline, .pase")) {
      return;
    }
    conContenido.push(sec);
    if (!primeraMarcada) {
      sec.classList.add("sec-primera");
      primeraMarcada = true;
    }
    if (sec.id === "sec-galeria") {
      sec.classList.add("sec-galeria");
      prev = "galeria";
      return;
    }
    if (sec.id === "sec-cierre") {
      sec.classList.add("sec-cierre");
      prev = "cierre";
      return;
    }
    const esDestacada =
      (sec.querySelector("#cuenta") || sec.querySelector("#form-rsvp")) &&
      destacadas < 2 &&
      prev !== "c";
    if (esDestacada) {
      sec.classList.add("sec-c");
      destacadas++;
      prev = "c";
      return;
    }
    const clase = prev === "a" ? "sec-b" : (prev === "b" ? "sec-a" : (paso % 2 === 0 ? "sec-a" : "sec-b"));
    sec.classList.add(clase);
    paso++;
    prev = clase === "sec-a" ? "a" : "b";
  });

  const tipoSep = sepActivo();
  if (tipoSep && tipoSep !== "recto") {
    conContenido.forEach((sec, idx) => {
      if (idx === 0) return;
      const plana = !tieneOndaEn(sec, tipoSep);
      sec.insertAdjacentElement("beforebegin", crearSep(tipoSep, plana));
    });
  }
}

document.addEventListener("ke-sep-listo", programarPaleta);

if (main) {
  main.querySelectorAll("section").forEach(decorar);
  aplicarPaletaSecciones();
  new MutationObserver((cambios) => {
    const soloSep = cambios.every((c) =>
      c.type === "childList" &&
      Array.from(c.addedNodes).every((n) => n.nodeType === 1 && n.classList && n.classList.contains("sep-deco")) &&
      Array.from(c.removedNodes).every((n) => n.nodeType === 1 && n.classList && n.classList.contains("sep-deco"))
    );
    if (soloSep) return;
    cambios.forEach((c) => {
      if (c.type === "childList") {
        c.addedNodes.forEach((n) => {
          if (n.nodeType === 1 && n.tagName === "SECTION") decorar(n);
        });
      }
    });
    programarPaleta();
  }).observe(main, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["hidden", "style"]
  });
}

/* Visor de fotos: reinicia el efecto al cambiar de foto */
new MutationObserver((cambios, obs) => {
  const lb = document.getElementById("lightbox");
  if (!lb) return;
  const img = lb.querySelector("img");
  img.addEventListener("load", () => {
    img.classList.remove("cambia");
    void img.offsetWidth;
    img.classList.add("cambia");
  });
  obs.disconnect();
}).observe(document.body, { childList: true });

/* Decoración y fondo según la plantilla */
async function decoracion() {
  if (!idInvitacion) return;
  try {
    const inv = await getDoc(doc(db, "invitations", idInvitacion));
    if (!inv.exists() || !inv.data().template) return;
    const t = await getDoc(doc(db, "templates", inv.data().template));
    if (!t.exists()) return;
    const x = t.data();

    if (["corazones", "estrellas", "nubes", "burbujas"].includes(x.deco)) {
      document.body.classList.add("deco-" + x.deco);
    }

    if (typeof x.fondo === "string" && /^[a-z0-9-]{2,30}$/.test(x.fondo)) {
      document.body.classList.add("fondo-" + x.fondo);
      const p = document.getElementById("portada");
      if (p && !p.querySelector(".rama")) {
        ["izq", "der"].forEach((lado) => {
          const r = document.createElement("div");
          r.className = "rama rama-" + lado;
          r.setAttribute("aria-hidden", "true");
          p.appendChild(r);
        });
      }
    }
  } catch (e) { console.error(e); }
}
decoracion();
