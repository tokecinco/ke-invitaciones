import { db } from "./firebase.js";
import { doc, getDoc }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { consultaLigera } from "./fs-ligero.js";

const $ = (id) => document.getElementById(id);
const POR_PAGINA = 8;
const CATEGORIAS_BASE = [
  ["cumpleanos", "Cumpleaños infantiles"], ["quince", "15 años"], ["boda", "Casamientos"],
  ["bautismo", "Bautismos"], ["babyshower", "Baby shower"], ["aniversario", "Aniversarios"],
  ["especial", "Eventos especiales"]
];
const ORDEN_CATS = [
  "boda", "quince", "dieciocho", "cumpleanos", "cumple-adultos",
  "babyshower", "bautismo", "comunion", "egresados",
  "aniversario", "retro", "especial"
];
let CATEGORIAS = CATEGORIAS_BASE;
const base = location.origin + location.pathname.replace(/[^/]*$/, "");

const css = document.createElement("link");
css.rel = "stylesheet";
css.href = "css/disenos.css?v=3";
document.head.appendChild(css);

function el(tag, clase, texto) {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto) e.textContent = texto;
  return e;
}

function bordes(s) {
  const izq = s.scrollLeft > 4;
  const der = s.scrollLeft + s.clientWidth < s.scrollWidth - 4;
  s.classList.toggle("mas-izq", izq);
  s.classList.toggle("mas-der", der);
}

async function iniciar() {
  const sec = $("modelos");
  if (!sec) return;
  const titulo = sec.querySelector("h2");
  if (titulo) titulo.textContent = "Nuestros Diseños";
  ["chips", "grid", "nota"].forEach((id) => { const e = $(id); if (e) e.style.display = "none"; });

  const cont = el("div", "dis");
  cont.appendChild(el("p", "dis-carga", "Cargando diseños..."));
  sec.appendChild(cont);

  let tpl = [], demos = {}, wa = "";
  try {
    const [tp, site, cats] = await Promise.all([
      consultaLigera("templates", ["name", "category", "active", "showHome", "colors", "font", "sampleImage"]),
      getDoc(doc(db, "settings", "site")),
      getDoc(doc(db, "settings", "categories"))
    ]);
    tpl = tp.map(({ id, x }) => ({ id, ...x }))
      .filter((m) => m.active !== false && m.showHome !== false && m.category !== "pase");
    if (site.exists()) {
      demos = site.data().demos || {};
      wa = String(site.data().whatsapp || "").replace(/\D/g, "");
    }
    if (cats.exists() && Array.isArray(cats.data().items)) {
      CATEGORIAS = cats.data().items
        .filter((c) => c && typeof c.id === "string" && typeof c.name === "string" && c.id !== "pase")
        .map((c) => [c.id, c.name]);
    }
  } catch (e) {
    console.error(e);
    cont.textContent = "No se pudieron cargar los diseños. Intentá de nuevo más tarde.";
    return;
  }

  cont.textContent = "";
  if (!tpl.length) { cont.textContent = "Pronto vamos a sumar diseños."; return; }

  const tieneDemo = (m) => !!demos[m.id];
  const tieneImg = (m) => !!(m.sampleImage && /^data:image\//.test(m.sampleImage));
  tpl.sort((a, b) => {
    const d = Number(tieneDemo(b)) - Number(tieneDemo(a));
    if (d) return d;
    const im = Number(tieneImg(b)) - Number(tieneImg(a));
    if (im) return im;
    return String(a.name || "").localeCompare(String(b.name || ""), "es");
  });

  const posCat = (id) => {
    const i = ORDEN_CATS.indexOf(id);
    return i === -1 ? 999 : i;
  };
  const cats = CATEGORIAS
    .filter(([k]) => tpl.some((m) => m.category === k))
    .sort((a, b) => posCat(a[0]) - posCat(b[0]) || a[1].localeCompare(b[1], "es"));

  let filtro = "";
  let limite = POR_PAGINA;

  const chips = el("div", "dis-chips");
  const grid = el("div", "dis-grid");
  const masWrap = el("div", "dis-mas-wrap");
  const btnMas = el("button", "dis-mas", "Ver más diseños");
  btnMas.type = "button";
  masWrap.appendChild(btnMas);
  cont.append(chips, grid, masWrap);

  chips.addEventListener("scroll", () => bordes(chips), { passive: true });
  window.addEventListener("resize", () => bordes(chips));

  btnMas.addEventListener("click", () => {
    limite += POR_PAGINA;
    pintar();
  });

  function pintarChips() {
    chips.textContent = "";
    [["", "Todos"]].concat(cats).forEach(([k, t]) => {
      const b = el("button", k === filtro ? "on" : "", t);
      b.type = "button";
      b.addEventListener("click", () => {
        filtro = k;
        limite = POR_PAGINA;
        pintarChips();
        pintar();
        const on = chips.querySelector(".on");
        if (on) on.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
      });
      chips.appendChild(b);
    });
    requestAnimationFrame(() => bordes(chips));
  }

  function tarjeta(m) {
    const c = el("div", "dis-card");
    const col = m.colors || {};
    const p = el("div", "dis-portada");
    if (m.sampleImage && /^data:image\//.test(m.sampleImage)) {
      p.style.backgroundImage = 'url("' + m.sampleImage + '")';
    } else {
      p.style.background = "linear-gradient(160deg, " + (col.suave || "#f6dde2") + ", " + (col.fondo || "#fffaf3") + ")";
      p.style.color = col.acento || "#c9a24b";
      if (typeof m.font === "string") p.style.fontFamily = m.font;
      p.textContent = m.name || "";
    }

    const cu = el("div", "dis-cuerpo");
    cu.appendChild(el("h3", "dis-nombre", m.name || ""));
    const cat = (CATEGORIAS.find((x) => x[0] === m.category) || [0, ""])[1];
    if (!filtro && cat) cu.appendChild(el("span", "dis-cat", cat));

    const acc = el("div", "dis-acciones");
    if (demos[m.id]) {
      const ver = el("a", "dis-ver", "Ver demo");
      ver.href = base + "i/" + demos[m.id];
      ver.target = "_blank";
      ver.rel = "noopener";
      acc.appendChild(ver);

      if (wa) {
        const q = el("a", "dis-quiero", "Elegir diseño");
        q.href = "https://wa.me/" + wa + "?text=" +
          encodeURIComponent('Hola! Me interesa la invitación digital modelo "' + (m.name || "") + '".');
        q.target = "_blank";
        q.rel = "noopener";
        acc.appendChild(q);
      }
    } else if (wa) {
      const cons = el("a", "dis-consultar", "Consultar modelo");
      cons.href = "https://wa.me/" + wa + "?text=" +
        encodeURIComponent('Hola! Me interesa la invitación digital modelo "' + (m.name || "") + '".');
      cons.target = "_blank";
      cons.rel = "noopener";
      acc.appendChild(cons);
    }

    if (acc.children.length) cu.appendChild(acc);
    c.append(p, cu);
    return c;
  }

  function pintar() {
    grid.textContent = "";
    const visibles = tpl.filter((m) => !filtro || m.category === filtro);
    visibles.slice(0, limite).forEach((m) => grid.appendChild(tarjeta(m)));
    const restantes = visibles.length - limite;
    masWrap.hidden = restantes <= 0;
    if (restantes > 0) {
      btnMas.textContent = "Ver más diseños (" + restantes + " más)";
    }
  }

  pintarChips();
  pintar();
  setTimeout(() => bordes(chips), 300);
}

iniciar();
