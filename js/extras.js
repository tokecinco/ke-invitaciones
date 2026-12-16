import { db } from "./firebase.js";
import { doc, getDoc }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const idInvitacion = new URLSearchParams(location.search).get("i");

["css/extras.css", "css/fondos.css?v=7", "css/paleta.css?v=5"].forEach((href) => {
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
    const antesRsvp = ["sec-dress", "sec-antojos", "sec-regalo", "sec-playlist", "sec-espejo", "sec-fotocabina", "sec-hashtag", "sec-predicciones"]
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

  visibles.forEach((sec) => {
    sec.classList.remove("sec-a", "sec-b", "sec-c", "sec-galeria", "sec-cierre", "sec-primera");
    if (!sec.textContent.trim() && !sec.querySelector("iframe, img, form, .cuenta, .timeline, .pase")) {
      return;
    }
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
}

if (main) {
  main.querySelectorAll("section").forEach(decorar);
  aplicarPaletaSecciones();
  new MutationObserver((cambios) => {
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
