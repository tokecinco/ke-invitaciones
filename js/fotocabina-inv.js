import { db } from "./firebase.js";
import { doc, getDoc, getDocs, collection, query, where }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const params = new URLSearchParams(location.search);
const idInv = params.get("i");
const idGuest = params.get("g");
const $ = (id) => document.getElementById(id);
const imgOk = (s) => typeof s === "string" && (/^data:image\//i.test(s) || /^https:\/\//i.test(s));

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
    if (d.active !== true || d.package !== "premium" || d.photobooth === false) return;

    let fotos = [];
    try {
      const s = await getDocs(query(collection(db, "photobooth"), where("invitationId", "==", idInv)));
      fotos = s.docs.map((x) => x.data())
        .filter((x) => x && imgOk(x.photo))
        .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    } catch (e) { console.error(e); }

    cuandoListo(() => construir(d, fotos));
  } catch (e) { console.error(e); }
}

function construir(d, fotos) {
  const r = $("form-rsvp");
  const ref = r ? r.closest("section") : null;
  if (!ref || $("sec-fotocabina")) return;

  const st = document.createElement("style");
  st.textContent =
    ".fc-inv-tira{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin:14px 0 8px}" +
    ".fc-inv-mini{width:68px;background:#fff;padding:4px 4px 12px;border-radius:3px;box-shadow:0 5px 14px rgba(0,0,0,.16)}" +
    ".fc-inv-mini:nth-child(odd){transform:rotate(-3deg)}.fc-inv-mini:nth-child(even){transform:rotate(3deg)}" +
    ".fc-inv-mini img{width:100%;aspect-ratio:1/1;object-fit:cover;display:block}";
  document.head.appendChild(st);

  const s = el("section");
  s.id = "sec-fotocabina";

  const ic = el("div", "icono");
  ic.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<rect x="4" y="2.5" width="16" height="19" rx="1.5"/><rect x="6.5" y="5" width="11" height="10.5" rx=".5"/><circle cx="10" cy="8.5" r="1.2"/><path d="M6.5 15.5l3.8-3.8 2.5 2.5 1.7-1.7 3 3"/><path d="M8.5 18.8h5"/></svg>';
  s.append(ic, el("h2", null, "Fotocabina Virtual"));
  s.appendChild(el("p", null, d.photoboothOpen === false
    ? (fotos.length
        ? "Mirá las fotos Polaroid y recuerdos que dejaron los invitados."
        : "Acá vas a poder ver las fotos y recuerdos del evento.")
    : "Sacate una foto estilo Polaroid y dejá un mensaje en el muro del evento."));

  if (fotos.length) {
    const tira = el("div", "fc-inv-tira");
    fotos.slice(0, 4).forEach((f) => {
      const m = el("div", "fc-inv-mini");
      const im = document.createElement("img");
      im.src = f.photo; im.alt = f.name; im.loading = "lazy";
      m.appendChild(im);
      tira.appendChild(m);
    });
    s.appendChild(tira);
  }

  const base = location.origin + location.pathname.replace(/[^/]*$/, "");
  const cerrada = d.photoboothOpen === false;
  const a = el("a", "boton", cerrada
    ? (fotos.length ? "Ver muro (" + fotos.length + ")" : "Ver Fotocabina")
    : (fotos.length ? "Ver muro / Subir foto (" + fotos.length + ")" : "Abrir Fotocabina"));
  a.href = base + "fotocabina.html?i=" + encodeURIComponent(idInv) + (idGuest ? "&g=" + encodeURIComponent(idGuest) : "");
  a.addEventListener("click", (e) => {
    const nueva = window.open(a.href, "_blank");
    if (nueva) e.preventDefault();
    try {
      sessionStorage.setItem("ke-abierta-" + idInv, "1");
      sessionStorage.setItem("ke-ir-fc-" + idInv, "1");
      if (location.hash !== "#sec-fotocabina") {
        history.replaceState(null, "", location.pathname + location.search + "#sec-fotocabina");
      }
    } catch (e) {}
  });
  s.appendChild(a);

  ref.insertAdjacentElement("beforebegin", s);

  let volverAqui = location.hash === "#sec-fotocabina";
  try {
    if (sessionStorage.getItem("ke-ir-fc-" + idInv) === "1") {
      volverAqui = true;
      sessionStorage.removeItem("ke-ir-fc-" + idInv);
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
