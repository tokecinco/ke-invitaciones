import { db } from "./firebase.js";
import {
  doc, getDoc, collection, addDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const idInvitacion = params.get("i");
const idInvitado = params.get("g");
const REDUCIR = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
const LIMITES = {
  basico: { maxPhotos: 7, music: true, personalized: false },
  premium: { maxPhotos: 9, music: true, personalized: true },
  pase: { maxPhotos: 1, music: false, personalized: true }
};
const SVG_PIN =
  '<svg viewBox="0 0 24 24" aria-hidden="true">' +
  '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>' +
  '<circle cx="12" cy="10" r="3"/></svg>';
const SVG_CAL =
  '<svg viewBox="0 0 24 24" aria-hidden="true">' +
  '<rect x="3" y="4" width="18" height="18" rx="2"/>' +
  '<line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>' +
  '<line x1="3" y1="10" x2="21" y2="10"/></svg>';

function mostrarError(texto) {
  $("cargando").hidden = true;
  $("error").textContent = texto;
  $("error").hidden = false;
}
function urlSegura(url) {
  return typeof url === "string" && /^https:\/\//i.test(url);
}
/* Lugares de "Cuándo y dónde": todos con el mismo formato
   (estrellita, título, horario dorado, dirección y botón de mapa) */
function armarLugares(d) {
  const dos = !!(d.venue2 || d.address2);
  const conLugar = !!(d.venue || d.address) || dos;
  const nuevo = (tag, clase, texto) => {
    const e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto) e.textContent = texto;
    return e;
  };

  const previos = [];
  if (conLugar) previos.push(nuevo("span", "lugar-sep", "✦"));
  if (d.venueLabel) previos.push(nuevo("p", "lugar-etq", d.venueLabel));
  if (conLugar && d.time) previos.push(nuevo("p", "lugar-hora", d.time + " hs"));
  previos.forEach((e) => $("lugar").insertAdjacentElement("beforebegin", e));
  if (!dos) return;

  const caja = nuevo("div", "lugar2");
  caja.appendChild(nuevo("span", "lugar-sep", "✦"));
  if (d.venue2Label) caja.appendChild(nuevo("p", "lugar-etq", d.venue2Label));
  if (d.venue2Time) caja.appendChild(nuevo("p", "lugar-hora", d.venue2Time + " hs"));
  caja.appendChild(nuevo("p", "lugar-texto", [d.venue2, d.address2].filter(Boolean).join(" - ")));
  if (urlSegura(d.mapsUrl2)) {
    const b = nuevo("a", "boton con-ico");
    b.innerHTML = SVG_PIN + "<span>Ver en Google Maps</span>";
    b.href = d.mapsUrl2;
    b.target = "_blank";
    b.rel = "noopener";
    caja.appendChild(b);
  }
  $("btn-mapa").insertAdjacentElement("afterend", caja);
}

function pintarFechaTarjeton(d, fecha, conLugares) {
  const fh = $("fecha-hora");
  fh.textContent = "";
  fh.className = "fecha-tarjeton";

  const diaSem = fecha.toLocaleDateString("es-AR", { weekday: "long" });
  const diaNum = fecha.toLocaleDateString("es-AR", { day: "numeric" });
  const mes = fecha.toLocaleDateString("es-AR", { month: "long" });
  const anio = fecha.toLocaleDateString("es-AR", { year: "numeric" });

  const top = document.createElement("span");
  top.className = "ft-mes";
  top.textContent = mes + " · " + anio;

  const mid = document.createElement("div");
  mid.className = "ft-centro";
  const sem = document.createElement("span");
  sem.className = "ft-lado";
  sem.textContent = diaSem;
  const num = document.createElement("strong");
  num.className = "ft-dia";
  num.textContent = diaNum;
  const horaEl = document.createElement("span");
  horaEl.className = "ft-lado";
  horaEl.textContent = (!conLugares && d.time) ? (d.time + " hs") : "Agendalo";
  mid.append(sem, num, horaEl);
  fh.append(top, mid);

  const p2 = (n) => String(n).padStart(2, "0");
  const fmt = (dt) => dt.getFullYear() + p2(dt.getMonth() + 1) + p2(dt.getDate()) +
    "T" + p2(dt.getHours()) + p2(dt.getMinutes()) + "00";
  const fin = new Date(fecha.getTime() + 4 * 3600 * 1000);
  const sig = new Date(fecha.getTime() + 86400000);
  const fechasCal = d.time
    ? fmt(fecha) + "/" + fmt(fin)
    : fecha.getFullYear() + p2(fecha.getMonth() + 1) + p2(fecha.getDate()) + "/" +
      sig.getFullYear() + p2(sig.getMonth() + 1) + p2(sig.getDate());

  const cal = document.createElement("a");
  cal.className = "ft-cal";
  cal.target = "_blank";
  cal.rel = "noopener";
  cal.innerHTML = SVG_CAL + "<span>Agendar en Google Calendar</span>";
  cal.href = "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    "&text=" + encodeURIComponent([d.honoree, d.eventType].filter(Boolean).join(" - ") || "Evento") +
    "&dates=" + fechasCal +
    "&details=" + encodeURIComponent("Invitación: " + location.href) +
    "&location=" + encodeURIComponent([d.venue, d.address].filter(Boolean).join(", "));
  fh.insertAdjacentElement("afterend", cal);
}

function imagenSegura(url) {
  return typeof url === "string" && (/^https:\/\//i.test(url) || /^data:image\//i.test(url));
}

async function cargar() {
  if (!idInvitacion) return mostrarError("Falta el identificador de la invitación.");

  let d;
  try {
    const snap = await getDoc(doc(db, "invitations", idInvitacion));
    if (!snap.exists()) return mostrarError("Invitación no encontrada.");
    d = snap.data();
  } catch (e) {
    console.error(e);
    return mostrarError("Esta invitación no existe o no está disponible.");
  }
  if (d.active !== true) return mostrarError("Esta invitación no está disponible.");

  const clave = d.package === "premium" ? "premium" : (d.package === "pase" ? "pase" : "basico");
  let lim = { ...LIMITES[clave] };
  let tpl = null;
  try {
    const [p, t] = await Promise.all([
      getDoc(doc(db, "settings", "packages")).catch(() => null),
      d.template ? getDoc(doc(db, "templates", d.template)).catch(() => null) : null
    ]);
    if (p && p.exists() && p.data()[clave]) {
      const g = p.data()[clave];
      lim = {
        maxPhotos: g.maxPhotos || lim.maxPhotos,
        music: p.data().v3 === true ? !!g.music : (clave === "pase" ? false : true),
        personalized: !!g.personalized
      };
    }
    if (t && t.exists()) tpl = t.data();
  } catch (e) { console.error(e); }
  if (clave === "pase") lim = { ...LIMITES.pase };

  let invitado = null;
  if (idInvitado && lim.personalized) {
    try {
      const gs = await getDoc(doc(db, "guests", idInvitado));
      if (gs.exists() && gs.data().invitationId === idInvitacion) {
        invitado = { id: idInvitado, ...gs.data() };
      }
    } catch (e) { console.error(e); }
  }

  mostrar(d, lim, invitado, tpl);
}
function aplicarNombrePortada(nombre, modo) {
  const el = $("nombre");
  el.textContent = "";
  el.style.whiteSpace = "";
  el.style.fontSize = "";
  if (modo === "2") {
    const m = nombre.match(/^(.+?\s+(?:&|y|e))\s+(.+)$/i);
    let lineas;
    if (m) {
      lineas = [m[1], m[2]];
    } else {
      const pal = nombre.split(/\s+/).filter(Boolean);
      const mit = Math.ceil(pal.length / 2);
      lineas = pal.length > 1 ? [pal.slice(0, mit).join(" "), pal.slice(mit).join(" ")] : [nombre];
    }
    lineas.forEach((l, i) => {
      if (i > 0) el.appendChild(document.createElement("br"));
      el.append(l);
    });
    return;
  }
  el.textContent = nombre;
  if (modo === "1") {
    el.style.whiteSpace = "nowrap";
    const invEl = $("invitacion");
    const ajustar = () => {
      if (invEl && invEl.hidden) return;
      el.style.fontSize = "";
      const maxW = (el.parentElement ? el.parentElement.getBoundingClientRect().width : window.innerWidth) - 32;
      const ancho = el.getBoundingClientRect().width;
      if (maxW > 0 && ancho > maxW) {
        const fs = parseFloat(getComputedStyle(el).fontSize);
        if (fs > 16) el.style.fontSize = Math.floor(fs * (maxW / ancho)) + "px";
      }
    };
    if (invEl && invEl.hidden) {
      const mo = new MutationObserver(() => {
        if (!invEl.hidden) { mo.disconnect(); requestAnimationFrame(ajustar); }
      });
      mo.observe(invEl, { attributes: true, attributeFilter: ["hidden"] });
    } else {
      requestAnimationFrame(ajustar);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustar);
  }
}
function mostrar(d, lim, invitado, tpl) {
  const plantillas = ["cumple", "quince", "boda"];
  if (plantillas.includes(d.template)) document.body.classList.add("tpl-" + d.template);

  const nombre = d.honoree || "";
  document.title = nombre ? nombre + " - Invitación" : "Invitación";
  $("sobre-nombre").textContent = nombre;
  aplicarNombrePortada(nombre, d.honoreeLines);
  $("tipo").textContent = d.eventType || "";
  $("bienvenida").textContent = d.welcome || "";
  $("mensaje").textContent = d.message || "";

  if (invitado) personalizar(invitado);

  const fotos = Array.isArray(d.photos) ? d.photos.filter(imagenSegura) : [];
  const usarMuestra = tpl && imagenSegura(tpl.sampleImage) &&
    tpl.sampleHasText !== true &&
    !fotos.length &&
    (d.useTemplateCover === true || tpl.sampleAsCover === true);
  const portada = usarMuestra ? tpl.sampleImage : (fotos[0] || "");
  const galeria = usarMuestra
    ? fotos.slice(0, Math.max(lim.maxPhotos - 1, 0))
    : fotos.slice(1, lim.maxPhotos);

  if (portada) {
    $("portada").style.setProperty("--foto", 'url("' + portada + '")');
    $("portada").classList.add("con-foto");
  }
  decorarPortada();
  armarGaleria(galeria, d.galleryType);

  const fecha = d.date ? new Date(d.date + "T" + (d.time || "00:00") + ":00") : null;
  const conLugares = !!(d.venue || d.address || d.venue2 || d.address2);
  if (fecha && !isNaN(fecha)) {
    pintarFechaTarjeton(d, fecha, conLugares);
    iniciarCuenta(fecha);
  } else {
    $("fecha-hora").textContent = "";
    $("cuenta").parentElement.hidden = true;
  }

  $("lugar").textContent = [d.venue, d.address].filter(Boolean).join(" - ");
  if (urlSegura(d.mapsUrl)) {
    const bm = $("btn-mapa");
    bm.href = d.mapsUrl;
    bm.classList.add("con-ico");
    bm.innerHTML = SVG_PIN + "<span>Ver en Google Maps</span>";
    bm.hidden = false;
  }
  armarLugares(d);
  if (d.info) {
    $("info").textContent = d.info;
    $("sec-info").hidden = false;
  }

  const antesDelFormulario = $("form-rsvp").closest("section");
  const dressColors = (Array.isArray(d.dressColors) ? d.dressColors : [])
    .filter((c) => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c))
    .slice(0, 5);
  if (d.dressCode || dressColors.length) {
    const secDress = agregarSeccion("sec-dress", "Dress code", d.dressCode || "", antesDelFormulario, false);
    if (dressColors.length && secDress) {
      const wrap = document.createElement("div");
      wrap.className = "dress-paleta";
      if (d.dressColorsLabel) {
        const etq = document.createElement("p");
        etq.className = "dress-paleta-etq";
        etq.textContent = d.dressColorsLabel;
        wrap.appendChild(etq);
      }
      const circs = document.createElement("div");
      circs.className = "dress-circulos";
      dressColors.forEach((hex) => {
        const sp = document.createElement("span");
        sp.className = "dress-circulo";
        sp.style.background = hex;
        circs.appendChild(sp);
      });
      wrap.appendChild(circs);
      let card = secDress.querySelector(".tarjeta-esp");
      if (!d.dressCode) {
        if (card) card.remove();
        card = document.createElement("div");
        card.className = "tarjeta-esp";
        secDress.appendChild(card);
      }
      if (card) card.appendChild(wrap);
    }
  }
  if (d.gift && d.package !== "pase") agregarSeccion("sec-regalo", "Regalo", d.gift, antesDelFormulario, true);

  const hayMusica = lim.music && urlSegura(d.music);
  if (hayMusica) configurarMusica(d.music);
  configurarRsvp(d, invitado);
  configurarCompartir(nombre);
  agregarFirma(d);

  let irFotocabina = location.hash === "#sec-fotocabina";
  let yaAbierta = irFotocabina;
  try {
    if (sessionStorage.getItem("ke-ir-fc-" + idInvitacion) === "1") irFotocabina = yaAbierta = true;
    if (sessionStorage.getItem("ke-abierta-" + idInvitacion) === "1") yaAbierta = true;
  } catch (e) {}

  $("cargando").hidden = true;
  if (yaAbierta) {
    $("sobre").hidden = true;
    $("invitacion").hidden = false;
    if (!irFotocabina) window.scrollTo(0, 0);
    activarRevelado();
    if (hayMusica) reproducir();
  } else {
    $("sobre").hidden = false;
  }

  $("btn-abrir").addEventListener("click", () => {
    try { sessionStorage.setItem("ke-abierta-" + idInvitacion, "1"); } catch (e) {}
    const caja = document.querySelector(".sobre-caja");
    const sobreEl = $("sobre");
    const invEl = $("invitacion");
    if (REDUCIR) {
      sobreEl.hidden = true;
      invEl.hidden = false;
      window.scrollTo(0, 0);
      activarRevelado();
      if (hayMusica) reproducir();
      return;
    }
    caja.classList.add("saliendo");
    sobreEl.classList.add("saliendo");
    invEl.style.opacity = "0";
    invEl.hidden = false;
    window.scrollTo(0, 0);
    activarRevelado();
    if (hayMusica) reproducir();
    setTimeout(() => {
      sobreEl.hidden = true;
      invEl.classList.add("entrando");
      invEl.style.opacity = "";
      setTimeout(() => invEl.classList.remove("entrando"), 1400);
    }, 480);
  });
}

function agregarFirma(d) {
  if (d.showBrand === false || $("firma-ke")) return;
  const base = location.origin + location.pathname.replace(/[^/]*$/, "");
  const f = document.createElement("footer");
  f.id = "firma-ke";
  f.className = "firma-ke";
  const a = document.createElement("a");
  a.href = base;
  a.target = "_blank";
  a.rel = "noopener";
  const mono = document.createElement("span");
  mono.className = "firma-mono";
  mono.setAttribute("aria-hidden", "true");
  mono.textContent = "KE";
  const txt = document.createElement("span");
  txt.append("Invitación creada con ");
  const b = document.createElement("b");
  b.textContent = "KE Invitaciones";
  txt.appendChild(b);
  a.append(mono, txt);
  f.appendChild(a);
  $("invitacion").appendChild(f);
}

function personalizar(invitado) {
  const estilo = document.createElement("style");
  estilo.textContent =
    ".para{margin:14px 0 0;font-size:1.05rem;line-height:1.4}" +
    ".para b{color:var(--acento);font-size:1.25rem}" +
    ".portada .para{opacity:0;animation:subir 1s ease 2s forwards}" +
    ".portada.con-foto .para b{color:#fff}";
  document.head.appendChild(estilo);

  const enSobre = document.createElement("p");
  enSobre.className = "para";
  enSobre.append("Para ");
  const b1 = document.createElement("b");
  b1.textContent = invitado.name;
  enSobre.appendChild(b1);
  $("sobre-nombre").insertAdjacentElement("afterend", enSobre);

  const enPortada = document.createElement("p");
  enPortada.className = "para";
  enPortada.append("Invitación para ");
  const b2 = document.createElement("b");
  b2.textContent = invitado.name;
  enPortada.appendChild(b2);
  enPortada.appendChild(document.createElement("br"));
  enPortada.append("Lugares reservados: " + invitado.seats);
  $("bienvenida").insertAdjacentElement("afterend", enPortada);
}

function decorarPortada() {
  const p = $("portada");
  const linea = document.createElement("div");
  linea.className = "linea";
  $("nombre").insertAdjacentElement("afterend", linea);

  const flecha = document.createElement("div");
  flecha.className = "deslizar";
  flecha.innerHTML = "Deslizá<span>&#8595;</span>";
  p.appendChild(flecha);

  if (REDUCIR) return;
  for (let i = 0; i < 10; i++) {
    const b = document.createElement("span");
    b.className = "brillo";
    const t = 4 + Math.random() * 7;
    b.style.width = b.style.height = t + "px";
    b.style.left = Math.random() * 100 + "%";
    b.style.animationDuration = 7 + Math.random() * 8 + "s";
    b.style.animationDelay = Math.random() * 6 + "s";
    p.appendChild(b);
  }
}

function agregarSeccion(id, titulo, texto, antesDe, conCopiar) {
  const s = document.createElement("section");
  s.id = id;
  const h = document.createElement("h2");
  h.textContent = titulo;
  const p = document.createElement("p");
  p.className = "tarjeta-esp";
  p.textContent = texto;
  s.append(h, p);
  if (conCopiar && navigator.clipboard) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "boton";
    b.textContent = "Copiar";
    b.addEventListener("click", () => {
      navigator.clipboard.writeText(texto).then(() => { b.textContent = "Copiado ✓"; });
    });
    s.appendChild(b);
  }
  antesDe.insertAdjacentElement("beforebegin", s);
  return s;
}

function activarRevelado() {
  if (REDUCIR || !("IntersectionObserver" in window)) return;
  const obs = new IntersectionObserver((entradas) => {
    entradas.forEach((en) => {
      if (en.isIntersecting) {
        en.target.classList.add("visible");
        obs.unobserve(en.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll("#invitacion section:not(.portada)").forEach((sec) => {
    Array.from(sec.children).forEach((el, i) => {
      el.classList.add("reveal");
      el.style.transitionDelay = Math.min(i, 4) * 0.12 + "s";
      obs.observe(el);
    });
  });
}

/* Galería con visor a pantalla completa (con fondo difuminado y miniaturas abajo) */
let lbLista = [], lbIdx = 0, lbEl = null;

const TIPOS_GALERIA = ["polaroid", "masonry", "revista", "pelicula", "carrusel", "mosaico"];

function armarGaleria(lista, tipo) {
  if (!lista.length) return;
  const g = $("galeria");
  const conTipo = TIPOS_GALERIA.includes(tipo);
  if (conTipo) {
    g.classList.add("gal-" + tipo);
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "css/galerias.css?v=3";
    document.head.appendChild(css);
  }
  lista.forEach((src, i) => {
    const img = document.createElement("img");
    img.src = src;
    img.alt = "Foto " + (i + 1);
    img.loading = "lazy";
    const marcarOrientacion = () => {
      if (!img.naturalWidth || !img.naturalHeight) return;
      const r = img.naturalWidth / img.naturalHeight;
      img.classList.remove("foto-h", "foto-v", "foto-c");
      if (r > 1.15) img.classList.add("foto-h");
      else if (r < 0.88) img.classList.add("foto-v");
      else img.classList.add("foto-c");
    };
    if (img.complete) marcarOrientacion();
    else img.addEventListener("load", marcarOrientacion, { once: true });
    img.addEventListener("click", () => abrirVisor(lista, i));
    g.appendChild(img);
  });
  $("sec-galeria").hidden = false;
  if (tipo === "carrusel" && lista.length > 1) activarCarrusel(g, lista.length);
}

/* Carrusel: puntitos, avance automático suave y pausa cuando la persona lo toca */
function activarCarrusel(g, n) {
  const puntos = document.createElement("div");
  puntos.className = "gal-puntos";
  const marcas = [];
  for (let i = 0; i < n; i++) {
    const p = document.createElement("span");
    p.addEventListener("click", () => { ultimoToque = Date.now(); ir(i); });
    puntos.appendChild(p);
    marcas.push(p);
  }
  g.insertAdjacentElement("afterend", puntos);

  let actual = 0;
  let ultimoToque = 0;
  let visible = true;
  const paso = () => {
    const im = g.querySelector("img");
    return im ? im.offsetWidth + 12 : g.clientWidth;
  };
  const marcar = () => marcas.forEach((p, i) => p.classList.toggle("activo", i === actual));
  function ir(i) {
    actual = i;
    marcar();
    g.scrollTo({ left: i * paso(), behavior: "smooth" });
  }
  marcar();

  g.addEventListener("scroll", () => {
    const i = Math.max(0, Math.min(n - 1, Math.round(g.scrollLeft / paso())));
    if (i !== actual) { actual = i; marcar(); }
  }, { passive: true });
  ["touchstart", "pointerdown", "wheel"].forEach((ev) =>
    g.addEventListener(ev, () => { ultimoToque = Date.now(); }, { passive: true }));

  if ("IntersectionObserver" in window) {
    new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(g);
  }
  const quieto = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!quieto) {
    setInterval(() => {
      if (document.hidden || !visible || Date.now() - ultimoToque < 6000) return;
      ir((actual + 1) % n);
    }, 4000);
  }
}

function crearVisor() {
  if (lbEl) return;
  lbEl = document.createElement("div");
  lbEl.id = "lightbox";
  lbEl.innerHTML =
    '<div class="lb-blur" aria-hidden="true"></div>' +
    '<button type="button" class="lb-btn lb-cerrar" aria-label="Cerrar">&times;</button>' +
    '<button type="button" class="lb-btn lb-ant" aria-label="Anterior">&#8249;</button>' +
    '<div class="lb-stage"><img class="lb-foto" alt=""></div>' +
    '<button type="button" class="lb-btn lb-sig" aria-label="Siguiente">&#8250;</button>' +
    '<div class="lb-pie"><div class="lb-cont"></div><div class="lb-thumbs"></div></div>';
  document.body.appendChild(lbEl);

  lbEl.querySelector(".lb-cerrar").addEventListener("click", cerrarVisor);
  lbEl.querySelector(".lb-ant").addEventListener("click", (e) => { e.stopPropagation(); moverVisor(-1); });
  lbEl.querySelector(".lb-sig").addEventListener("click", (e) => { e.stopPropagation(); moverVisor(1); });
  lbEl.addEventListener("click", (e) => {
    if (e.target === lbEl || e.target.classList.contains("lb-stage")) cerrarVisor();
  });

  let x0 = null;
  lbEl.querySelector(".lb-stage").addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  lbEl.querySelector(".lb-stage").addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) moverVisor(dx < 0 ? 1 : -1);
    x0 = null;
  });
  document.addEventListener("keydown", (e) => {
    if (!lbEl.classList.contains("abierto")) return;
    if (e.key === "Escape") cerrarVisor();
    if (e.key === "ArrowLeft") moverVisor(-1);
    if (e.key === "ArrowRight") moverVisor(1);
  });
}

function pintarVisor() {
  const src = lbLista[lbIdx];
  lbEl.querySelector(".lb-foto").src = src;
  lbEl.querySelector(".lb-blur").style.backgroundImage = 'url("' + src + '")';
  lbEl.querySelector(".lb-cont").textContent = (lbIdx + 1) + " / " + lbLista.length;
  const solo = lbLista.length < 2;
  lbEl.querySelector(".lb-ant").hidden = solo;
  lbEl.querySelector(".lb-sig").hidden = solo;
  const box = lbEl.querySelector(".lb-thumbs");
  const thumbs = box.querySelectorAll("img");
  thumbs.forEach((im, idx) => im.classList.toggle("activo", idx === lbIdx));
  const th = thumbs[lbIdx];
  if (th) {
    const left = th.offsetLeft - (box.clientWidth - th.offsetWidth) / 2;
    box.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }
}
function abrirVisor(lista, i) {
  crearVisor();
  const yaAbierto = lbEl.classList.contains("abierto");
  lbLista = lista; lbIdx = i;
  const box = lbEl.querySelector(".lb-thumbs");
  box.textContent = "";
  box.hidden = lista.length < 2;
  if (lista.length > 1) {
    lista.forEach((src, idx) => {
      const th = document.createElement("img");
      th.src = src;
      th.alt = "Miniatura " + (idx + 1);
      th.addEventListener("click", (e) => {
        e.stopPropagation();
        lbIdx = idx;
        pintarVisor();
      });
      box.appendChild(th);
    });
  }
  lbEl.classList.add("abierto");
  document.body.style.overflow = "hidden";
  requestAnimationFrame(pintarVisor);
  if (!yaAbierto) {
    try { history.pushState({ keLb: 1 }, ""); } catch (e) {}
  }
}
function moverVisor(paso) {
  lbIdx = (lbIdx + paso + lbLista.length) % lbLista.length;
  pintarVisor();
}
function cerrarVisor(desdePop = false) {
  if (!lbEl || !lbEl.classList.contains("abierto")) return;
  lbEl.classList.remove("abierto");
  document.body.style.overflow = "";
  if (!desdePop && history.state && history.state.keLb === 1) {
    try { history.back(); } catch (e) {}
  }
}
window.addEventListener("popstate", () => {
  if (lbEl && lbEl.classList.contains("abierto")) cerrarVisor(true);
});

const dos = (n) => String(n).padStart(2, "0");

function iniciarCuenta(fecha) {
  const actualizar = () => {
    let ms = fecha - new Date();
    if (ms < 0) ms = 0;
    const s = Math.floor(ms / 1000);
    $("c-dias").textContent = Math.floor(s / 86400);
    $("c-horas").textContent = dos(Math.floor((s % 86400) / 3600));
    $("c-min").textContent = dos(Math.floor((s % 3600) / 60));
    $("c-seg").textContent = dos(s % 60);
  };
  actualizar();
  setInterval(actualizar, 1000);
}

function configurarMusica(url) {
  const audio = $("audio");
  const btn = $("btn-musica");
  audio.src = url;
  btn.innerHTML = '<span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
  btn.hidden = false;
  audio.addEventListener("play", () => btn.classList.add("sonando"));
  audio.addEventListener("pause", () => btn.classList.remove("sonando"));
  btn.addEventListener("click", () => {
    if (audio.paused) reproducir(); else audio.pause();
  });
}
function reproducir() {
  const aud = $("audio");
  aud.muted = false;
  if (aud.paused) aud.play().catch(() => {});
}

function mostrarBotonWhatsapp(d, nombre, asiste, cantidad) {
  const numero = String(d.whatsapp || "").replace(/\D/g, "");
  if (numero.length < 8 || numero.length > 15) return;
  const texto = asiste
    ? "Hola! Soy " + nombre + ". Confirmo mi asistencia a " + (d.honoree || "el evento") +
      " (" + cantidad + " persona/s)."
    : "Hola! Soy " + nombre + ". Lamentablemente no voy a poder asistir a " +
      (d.honoree || "el evento") + ".";
  let a = $("btn-wa");
  if (!a) {
    a = document.createElement("a");
    a.id = "btn-wa";
    a.className = "boton";
    a.target = "_blank";
    a.rel = "noopener";
    $("r-estado").insertAdjacentElement("afterend", a);
  }
  a.textContent = "Avisar también por WhatsApp";
  a.href = "https://wa.me/" + numero + "?text=" + encodeURIComponent(texto);
}

function configurarRsvp(d, invitado) {
  const maximo = invitado ? invitado.seats : 20;
  const asisteSel = $("r-asiste");
  const cantInp = $("r-cantidad");

  const actualizarCantidad = () => {
    const noAsiste = asisteSel.value === "no";
    cantInp.hidden = noAsiste;
    cantInp.disabled = noAsiste;
  };
  asisteSel.addEventListener("change", actualizarCantidad);

  const completar = () => {
    if (invitado) {
      $("r-nombre").value = invitado.name;
      cantInp.max = invitado.seats;
      cantInp.value = invitado.seats;
    }
    actualizarCantidad();
  };
  completar();

  $("form-rsvp").addEventListener("submit", async (e) => {
    e.preventDefault();
    const estado = $("r-estado");
    const nombre = $("r-nombre").value.trim();
    const asiste = asisteSel.value === "si";
    let cantidad = parseInt(cantInp.value, 10);
    const mensaje = $("r-mensaje").value.trim();

    if (!nombre) { estado.textContent = "Escribí tu nombre."; return; }
    if (asiste && (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > maximo)) {
      estado.textContent = invitado
        ? "Tenés " + invitado.seats + " lugar(es) reservado(s). Elegí entre 1 y " + invitado.seats + "."
        : "La cantidad debe ser entre 1 y 20.";
      return;
    }
    if (!asiste) cantidad = 0;

    const datos = {
      invitationId: idInvitacion,
      name: nombre,
      attending: asiste,
      guests: cantidad,
      createdAt: serverTimestamp()
    };
    if (mensaje) datos.message = mensaje;
    if (invitado) datos.guestId = invitado.id;

    const boton = e.target.querySelector("button");
    boton.disabled = true;
    estado.textContent = "Enviando...";
    try {
      await addDoc(collection(db, "rsvps"), datos);
      estado.textContent = "¡Gracias! Tu respuesta fue enviada.";
      e.target.reset();
      completar();
      mostrarBotonWhatsapp(d, nombre, asiste, cantidad);
    } catch (err) {
      console.error(err);
      estado.textContent = "No se pudo enviar. Intentá de nuevo.";
    }
    boton.disabled = false;
  });
}

function configurarCompartir(nombre) {
  $("btn-compartir").addEventListener("click", () => {
    const texto = "Te invito a " + (nombre || "mi evento") + ": " + location.href;
    window.open("https://wa.me/?text=" + encodeURIComponent(texto), "_blank");
  });
}

cargar();
