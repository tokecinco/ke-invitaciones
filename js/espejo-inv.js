import { db } from "./firebase.js";
import { doc, getDoc }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const params = new URLSearchParams(location.search);
const idInv = params.get("i");
const idGuest = params.get("g");
const $ = (id) => document.getElementById(id);

function el(tag, clase, texto) {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto) e.textContent = texto;
  return e;
}

function cuandoListo(fn) {
  let n = 0;
  const t = setInterval(() => {
    n++;
    const c = $("cargando");
    const listo = c && c.hidden;
    if (listo || n > 80) {
      clearInterval(t);
      if (listo && $("error").hidden) fn();
    }
  }, 150);
}

async function iniciar() {
  if (!idInv) return;
  try {
    const inv = await getDoc(doc(db, "invitations", idInv));
    if (!inv.exists()) return;
    const d = inv.data();
    if (d.active !== true || d.package !== "premium" || d.selfieMirror === false) return;
    cuandoListo(() => construir());
  } catch (e) { console.error(e); }
}

function construir() {
  const r = $("form-rsvp");
  const ref = r ? r.closest("section") : null;
  if (!ref || $("sec-espejo")) return;

  const st = document.createElement("style");
  st.textContent =
    ".es-inv-marco{width:130px;aspect-ratio:3/4;margin:14px auto;border-radius:16px;padding:6px;" +
    "background:linear-gradient(145deg,color-mix(in srgb,var(--acento) 75%,#fff),var(--acento));" +
    "box-shadow:0 10px 24px rgba(0,0,0,.15);display:flex;align-items:center;justify-content:center}" +
    ".es-inv-vidrio{width:100%;height:100%;border-radius:11px;background:linear-gradient(135deg,rgba(255,255,255,.35),var(--suave) 50%,rgba(255,255,255,.18));" +
    "border:1px solid rgba(255,255,255,.6);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:var(--acento)}" +
    ".es-inv-vidrio span{font-size:.72rem;letter-spacing:2px;text-transform:uppercase}";
  document.head.appendChild(st);

  const s = el("section");
  s.id = "sec-espejo";

  const ic = el("div", "icono");
  ic.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<rect x="6" y="2.5" width="12" height="19" rx="6"/><path d="M10 7.5l3-3"/><path d="M10 11l4.5-4.5"/><circle cx="15.5" cy="15.5" r=".7"/></svg>';
  s.append(ic, el("h2", null, "Espejo Selfie Virtual"));
  s.appendChild(el("p", null, "Sacate una selfie en vivo con el marco personalizado del evento y guardala en tu celular."));

  const muestra = el("div", "es-inv-marco");
  const vidrio = el("div", "es-inv-vidrio");
  vidrio.innerHTML = '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">' +
    '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/>' +
    '<circle cx="12" cy="13" r="3.5"/></svg><span>Selfie</span>';
  muestra.appendChild(vidrio);
  s.appendChild(muestra);

  const base = location.origin + location.pathname.replace(/[^/]*$/, "");
  const a = el("a", "boton", "Abrir Espejo Selfie");
  a.href = base + "espejo.html?i=" + encodeURIComponent(idInv) + (idGuest ? "&g=" + encodeURIComponent(idGuest) : "");
  a.addEventListener("click", (e) => {
    const nueva = window.open(a.href, "_blank");
    if (nueva) e.preventDefault();
    try {
      sessionStorage.setItem("ke-abierta-" + idInv, "1");
      sessionStorage.setItem("ke-ir-espejo-" + idInv, "1");
      if (location.hash !== "#sec-espejo") {
        history.replaceState(null, "", location.pathname + location.search + "#sec-espejo");
      }
    } catch (e) {}
  });
  s.appendChild(a);

  ref.insertAdjacentElement("beforebegin", s);

  let volverAqui = location.hash === "#sec-espejo";
  try {
    if (sessionStorage.getItem("ke-ir-espejo-" + idInv) === "1") {
      volverAqui = true;
      sessionStorage.removeItem("ke-ir-espejo-" + idInv);
    }
  } catch (e) {}
  if (volverAqui) {
    setTimeout(() => {
      s.scrollIntoView({ behavior: "smooth", block: "start" });
      s.querySelectorAll(".reveal").forEach((el) => el.classList.add("visible"));
    }, 150);
  }
}

iniciar();
