import { auth } from "./firebase.js";

const RUN_QUERY_URL = "https://firestore.googleapis.com/v1/projects/ke-invitaciones/databases/(default)/documents:runQuery";

function leerValorFs(v) {
  if (!v || "nullValue" in v) return null;
  if ("stringValue" in v) return v.stringValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return Number(v.doubleValue);
  if ("timestampValue" in v) {
    const ms = Date.parse(v.timestampValue) || 0;
    return { seconds: Math.floor(ms / 1000), toDate: () => new Date(ms) };
  }
  if ("arrayValue" in v) {
    const arr = v.arrayValue && Array.isArray(v.arrayValue.values) ? v.arrayValue.values : [];
    return arr.map(leerValorFs);
  }
  if ("mapValue" in v) {
    const fields = (v.mapValue && v.mapValue.fields) || {};
    const obj = {};
    Object.keys(fields).forEach((k) => { obj[k] = leerValorFs(fields[k]); });
    return obj;
  }
  return "";
}

export async function consultaLigera(coleccion, campos, filtro) {
  const headers = { "Content-Type": "application/json" };
  if (auth && auth.currentUser) {
    const token = await auth.currentUser.getIdToken();
    headers["Authorization"] = "Bearer " + token;
  }

  const sq = {
    from: [{ collectionId: coleccion }],
    select: { fields: campos.map((c) => ({ fieldPath: c })) }
  };
  if (filtro && filtro.field) {
    sq.where = {
      fieldFilter: {
        field: { fieldPath: filtro.field },
        op: "EQUAL",
        value: { stringValue: String(filtro.value || "") }
      }
    };
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(RUN_QUERY_URL, {
      method: "POST",
      headers,
      body: JSON.stringify({ structuredQuery: sq }),
      signal: ctrl.signal
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const rows = await res.json();
    const out = [];
    rows.forEach((r) => {
      if (!r || !r.document || !r.document.name) return;
      const id = r.document.name.split("/").pop();
      const f = r.document.fields || {};
      const x = {};
      Object.keys(f).forEach((k) => { x[k] = leerValorFs(f[k]); });
      out.push({ id, x });
    });
    return out;
  } finally {
    clearTimeout(timer);
  }
}
