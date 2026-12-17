import { db } from "./firebase.js";
import { doc, getDoc, getDocs, setDoc, collection, query, where, getCountFromServer, serverTimestamp }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const idInv = new URLSearchParams(location.search).get("i");
const $ = (id) => document.getElementById(id);
const MAX_DISPOSITIVO = 3;
const MAX_ANTOJOS = 3;

const css = document.createElement("link");
css.rel = "stylesheet";
css.href = "css/babyshower.css?v=2";
document.head.appendChild(css);

function el(tag, clase, texto) {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto) e.textContent = texto;
  return e;
}

function icono(trazos) {
  const d = el("div", "icono");
  d.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + trazos + "</svg>";
  return d;
}

function antesDelFormulario(sec) {
  const r = $("form-rsvp");
  const s = r ? r.closest("section") : null;
  if (s) s.insertAdjacentElement("beforebegin", sec);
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

function enviados() {
  try { return parseInt(localStorage.getItem("ke-pred-" + idInv), 10) || 0; } catch (e) { return 0; }
}
function sumar() {
  try { localStorage.setItem("ke-pred-" + idInv, String(enviados() + 1)); } catch (e) {}
}

async function iniciar() {
  if (!idInv) return;
  let d;
  try {
    const s = await getDoc(doc(db, "invitations", idInv));
    if (!s.exists() || s.data().active !== true) return;
    d = s.data();
  } catch (e) { return; }

  cuandoListo(() => {
    antojos(d);
    predicciones(d);
  });
}

function clave(txt) {
  let h = 5381;
  for (const c of String(txt)) h = ((h << 5) + h + c.codePointAt(0)) >>> 0;
  return h.toString(36);
}
function misAntojos() {
  try { return JSON.parse(localStorage.getItem("ke-antojos-" + idInv)) || []; } catch (e) { return []; }
}
function guardarAntojo(k) {
  try { localStorage.setItem("ke-antojos-" + idInv, JSON.stringify(misAntojos().concat(k))); } catch (e) {}
}

function antojos(d) {
  if (d.cravingsEnabled !== true) return;
  const lista = (Array.isArray(d.cravings) ? d.cravings : [])
    .map((x) => String(x || "").trim().slice(0, 50))
    .filter(Boolean)
    .slice(0, 16);
  if (!lista.length) return;
  const puedeLlevar = d.cravingsClaim === true;

  const s = el("section");
  s.id = "sec-antojos";
  s.appendChild(icono(
    '<path d="M12 2a4 4 0 0 1 4 4c0 .7-.2 1.3-.5 1.9A3.5 3.5 0 0 1 19 11.4c0 1.4-.8 2.6-2 3.1V15H7v-.5A3.5 3.5 0 0 1 5 11.4a3.5 3.5 0 0 1 3.5-3.5C8.2 7.3 8 6.7 8 6a4 4 0 0 1 4-4Z"/>' +
    '<path d="M7 15l1.3 6h7.4L17 15"/>'
  ));
  s.appendChild(el("h2", null, "Antojitos de mamá"));
  const porDefecto = puedeLlevar
    ? "Los antojos de la futura mamá. ¡Tocá uno para llevarlo a la fiesta!"
    : "Los antojos favoritos de la futura mamá:";
  s.appendChild(el("p", null, String(d.cravingsNote || "").trim() || porDefecto));

  const box = el("div", "bs-antojos");
  s.appendChild(box);

  if (!puedeLlevar) {
    lista.forEach((txt) => box.appendChild(el("span", "bs-antojo", txt)));
    antesDelFormulario(s);
    return;
  }

  const formBox = el("div", "bs-llevar");
  const aviso = el("p", "bs-estado");
  s.append(formBox, aviso);
  let tomados = new Map();

  async function cargar() {
    try {
      const q = await getDocs(query(collection(db, "cravingClaims"), where("invitationId", "==", idInv)));
      tomados = new Map(q.docs.map((x) => [x.data().itemKey, x.data().name]));
    } catch (e) { console.error(e); }
  }

  function pintar() {
    box.textContent = "";
    lista.forEach((txt) => {
      const k = clave(txt);
      const b = el("button", "bs-antojo bs-antojo-btn");
      b.type = "button";
      if (tomados.has(k)) {
        b.classList.add("tomado");
        b.disabled = true;
        b.textContent = txt + " · lo lleva " + tomados.get(k);
      } else {
        b.textContent = txt;
        b.addEventListener("click", () => formulario(txt, k));
      }
      box.appendChild(b);
    });
  }

  function formulario(txt, k) {
    aviso.textContent = "";
    formBox.textContent = "";
    const f = el("div", "bs-llevar-form");
    f.appendChild(el("p", null, "¿Llevás " + txt + "?"));
    const input = document.createElement("input");
    input.type = "text"; input.placeholder = "Tu nombre"; input.maxLength = 60;
    const rsvp = $("r-nombre");
    if (rsvp && rsvp.value) input.value = rsvp.value;
    const ok = el("button", "boton", "Lo llevo yo");
    ok.type = "button";
    const no = el("button", "bs-cancelar", "Cancelar");
    no.type = "button";
    no.addEventListener("click", () => { formBox.textContent = ""; });
    ok.addEventListener("click", async () => {
      const nom = input.value.trim();
      if (!nom) { aviso.textContent = "Escribí tu nombre."; input.focus(); return; }
      if (misAntojos().length >= MAX_ANTOJOS) {
        aviso.textContent = "Ya elegiste varios antojitos desde este celular. ¡Gracias!";
        return;
      }
      ok.disabled = true;
      try {
        await setDoc(doc(db, "cravingClaims", idInv + "_" + k), {
          invitationId: idInv, itemKey: k, name: nom.slice(0, 60), createdAt: serverTimestamp()
        });
        tomados.set(k, nom.slice(0, 60));
        guardarAntojo(k);
        formBox.textContent = "";
        aviso.textContent = "¡Gracias! Vas a llevar: " + txt;
        pintar();
      } catch (e) {
        console.error(e);
        await cargar();
        formBox.textContent = "";
        aviso.textContent = tomados.has(k)
          ? "Ese antojito ya lo eligió otra persona."
          : "No se pudo guardar. Intentá de nuevo.";
        pintar();
      }
    });
    f.append(input, ok, no);
    formBox.appendChild(f);
    input.focus();
  }

  pintar();
  cargar().then(pintar);
  antesDelFormulario(s);
}

function votosCaja() {
  const caja = el("div", "bs-votos");
  const nena = el("span", "bs-voto", "🎀 Team Nena: 0");
  const nene = el("span", "bs-voto", "🩵 Team Nene: 0");
  caja.append(nena, nene);
  async function contar(team) {
    const r = await getCountFromServer(query(collection(db, "teamVotes"),
      where("invitationId", "==", idInv), where("team", "==", team)));
    return r.data().count;
  }
  async function actualizar() {
    try {
      const [a, b] = await Promise.all([contar("nena"), contar("nene")]);
      nena.textContent = "🎀 Team Nena: " + a;
      nene.textContent = "🩵 Team Nene: " + b;
    } catch (e) { console.error(e); caja.hidden = true; }
  }
  actualizar();
  return { caja, actualizar };
}

function predicciones(d) {
  if (d.babyPredictions !== true) return;
  const s = el("section");
  s.id = "sec-predicciones";
  s.appendChild(icono(
    '<path d="M12 3l1.9 4.2 4.6.5-3.4 3.1 1 4.5L12 13l-4.1 2.3 1-4.5L5.5 7.7l4.6-.5Z"/>' +
    '<path d="M5 19.5c2.5-1.5 4.5-1.5 7 0s4.5 1.5 7 0"/>'
  ));
  s.appendChild(el("h2", null, "Juego de predicciones"));
  const votos = d.babyShowTeam === true ? votosCaja() : null;

  if (d.babyPredictionsOpen === false) {
    s.appendChild(el("p", null, "Las predicciones ya cerraron. ¡Pronto descubrimos quién acertó!"));
    if (votos) s.appendChild(votos.caja);
    antesDelFormulario(s);
    return;
  }

  s.appendChild(el("p", null, "¿Cuándo llega el bebé y cómo va a ser? ¡Dejá tu pronóstico!"));

  const f = el("form", "bs-form");
  f.noValidate = true;

  const nombre = document.createElement("input");
  nombre.type = "text"; nombre.placeholder = "Tu nombre"; nombre.maxLength = 60;
  const rsvp = $("r-nombre");
  if (rsvp && rsvp.value) nombre.value = rsvp.value;

  let teamVal = "";
  let btnsTeam = [];
  if (d.babyShowTeam === true) {
    const lTeam = el("label", "bs-etq", "¿Qué equipo sos?");
    const row = el("div", "bs-teams");
    [["nena", "🎀 Team Nena"], ["nene", "🩵 Team Nene"]].forEach(([val, txt]) => {
      const b = el("button", "bs-team-btn", txt);
      b.type = "button";
      b.addEventListener("click", () => {
        teamVal = val;
        btnsTeam.forEach((x) => x.btn.classList.toggle("on", x.val === val));
      });
      btnsTeam.push({ val, btn: b });
      row.appendChild(b);
    });
    f.append(lTeam, row);
    if (votos) f.appendChild(votos.caja);
  }

  const lFecha = el("label", "bs-etq", "¿Qué fecha pensás que nace? (opcional)");
  const fecha = document.createElement("input");
  fecha.type = "date";

  const lPeso = el("label", "bs-etq", "¿Cuánto va a pesar? (opcional)");
  const peso = document.createElement("input");
  peso.type = "text"; peso.placeholder = "Ej: 3,250 kg"; peso.maxLength = 20;

  const lPar = el("label", "bs-etq", "¿A quién se va a parecer?");
  const parecido = document.createElement("select");
  [
    ["", "Elegí una opción (opcional)"],
    ["mama", "A mamá"],
    ["papa", "A papá"],
    ["ambos", "Mitad y mitad"]
  ].forEach(([v, t]) => {
    const o = document.createElement("option"); o.value = v; o.textContent = t; parecido.appendChild(o);
  });

  const btn = el("button", "boton", "Enviar mi predicción");
  btn.type = "submit";
  const estado = el("p", "bs-estado");

  f.prepend(nombre);
  f.append(lFecha, fecha, lPeso, peso, lPar, parecido, btn, estado);

  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nom = nombre.value.trim();
    const fec = fecha.value;
    const pes = peso.value.trim();
    const par = parecido.value;

    if (!nom) { estado.textContent = "Escribí tu nombre."; nombre.focus(); return; }
    if (d.babyShowTeam === true && !teamVal && !fec && !pes && !par) {
      estado.textContent = "Elegí al menos una predicción (por ejemplo Team Nena o Nene).";
      return;
    }
    if (!teamVal && !fec && !pes && !par) {
      estado.textContent = "Completá al menos una predicción (fecha, peso o parecido).";
      return;
    }
    if (enviados() >= MAX_DISPOSITIVO) {
      estado.textContent = "Ya enviaste tus predicciones desde este celular. ¡Gracias por jugar!";
      return;
    }

    const datos = {
      invitationId: idInv,
      name: nom.slice(0, 60),
      createdAt: serverTimestamp()
    };
    if (teamVal) datos.team = teamVal;
    if (fec) datos.birthDate = fec;
    if (pes) datos.weight = pes.slice(0, 20);
    if (par) datos.looksLike = par;

    btn.disabled = true;
    estado.textContent = "Guardando predicción...";
    try {
      const pref = doc(collection(db, "predictions"));
      await setDoc(pref, datos);
      if (teamVal) {
        try {
          await setDoc(doc(db, "teamVotes", pref.id), {
            invitationId: idInv, team: teamVal, createdAt: serverTimestamp()
          });
        } catch (e2) { console.error(e2); }
        if (votos) votos.actualizar();
      }
      sumar();
      f.reset();
      teamVal = "";
      btnsTeam.forEach((x) => x.btn.classList.remove("on"));
      estado.textContent = "¡Listo! Tu predicción quedó registrada para el juego ♥";
    } catch (err) {
      console.error(err);
      estado.textContent = "No se pudo enviar. Intentá de nuevo.";
    }
    btn.disabled = false;
  });

  s.appendChild(f);
  antesDelFormulario(s);
}

iniciar();
