const PROJECT_ID = "ke-invitaciones";
const BASE_FS = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

function leerCampo(fields, key) {
  const f = fields && fields[key];
  if (!f) return "";
  return typeof f.stringValue === "string" ? f.stringValue.trim() : "";
}

function textoSeguro(s, max = 140) {
  return String(s || "").replace(/\s+/g, " ").trim().slice(0, max);
}

async function leerDoc(coleccion, id) {
  if (!id || !/^[a-zA-Z0-9_-]{1,80}$/.test(id)) return null;
  try {
    const res = await fetch(`${BASE_FS}/${coleccion}/${encodeURIComponent(id)}`, {
      signal: AbortSignal.timeout(2500)
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data && data.fields ? data.fields : null;
  } catch (e) {
    return null;
  }
}

export async function onRequestGet(context) {
  const { request, env, params } = context;
  const partes = Array.isArray(params.path) ? params.path.filter(Boolean) : [];
  const invId = partes[0] || "";
  const guestId = partes[1] || "";

  let assetRes = await env.ASSETS.fetch(new URL("/invitacion", request.url));
  if (assetRes.status >= 300 && assetRes.status < 400) {
    const loc = assetRes.headers.get("location");
    if (loc) assetRes = await env.ASSETS.fetch(new URL(loc, request.url));
  }
  if (!assetRes.ok) {
    return env.ASSETS.fetch(request);
  }

  let titulo = "KE Invitaciones";
  let descripcion = "Invitaciones digitales interactivas para tus momentos especiales.";
  const ogImagen = new URL("/img/og-portada.png", request.url).toString();

  if (invId) {
    const [invFields, guestFields] = await Promise.all([
      leerDoc("invitations", invId),
      guestId ? leerDoc("guests", guestId) : Promise.resolve(null)
    ]);

    if (invFields) {
      const honoree = leerCampo(invFields, "honoree");
      const eventType = leerCampo(invFields, "eventType");
      const welcome = leerCampo(invFields, "welcome");
      const dateStr = leerCampo(invFields, "date");
      const guestInvId = leerCampo(guestFields, "invitationId");
      const guestName = guestFields && guestInvId === invId ? leerCampo(guestFields, "name") : "";

      const baseTitulo = [honoree, eventType].filter(Boolean).join(" · ") || "Estás invitado/a";
      titulo = textoSeguro(guestName ? `${guestName} — ${baseTitulo}` : baseTitulo, 90);

      if (guestName) {
        descripcion = textoSeguro(`Tenés tu invitación personal y pase digital para ${honoree || "el evento"}.`, 160);
      } else if (welcome) {
        descripcion = textoSeguro(welcome, 160);
      } else if (dateStr) {
        descripcion = textoSeguro(`Estás invitado/a a ${honoree || "este evento"} (${dateStr}).`, 160);
      } else {
        descripcion = textoSeguro(`Estás invitado/a a ${honoree || "este evento"}.`, 160);
      }
    }
  }

  const targetUrl =
    "/invitacion?i=" + encodeURIComponent(invId) +
    (guestId ? "&g=" + encodeURIComponent(guestId) : "");
  const headInject =
    `<base href="/">` +
    `<script>history.replaceState(null,"",${JSON.stringify(targetUrl)}+location.hash);</script>`;

  const rewritten = new HTMLRewriter()
    .on("head", {
      element(el) {
        el.prepend(headInject, { html: true });
      }
    })
    .on("title", {
      element(el) {
        el.setInnerContent(titulo);
      }
    })
    .on('meta[property="og:title"]', {
      element(el) {
        el.setAttribute("content", titulo);
      }
    })
    .on('meta[property="og:description"]', {
      element(el) {
        el.setAttribute("content", descripcion);
      }
    })
    .on('meta[property="og:image"]', {
      element(el) {
        el.setAttribute("content", ogImagen);
      }
    })
    .on('meta[name="twitter:image"]', {
      element(el) {
        el.setAttribute("content", ogImagen);
      }
    })
    .transform(assetRes);

  const headers = new Headers(rewritten.headers);
  headers.set("content-type", "text/html; charset=utf-8");
  headers.set("cache-control", "no-store");

  return new Response(rewritten.body, {
    status: 200,
    headers
  });
                       }
