const soportaArchivos = (() => {
  try {
    if (!navigator.share || !navigator.canShare) return false;
    const test = new File([new Uint8Array([1])], "t.jpg", { type: "image/jpeg" });
    return navigator.canShare({ files: [test] });
  } catch (e) {
    return false;
  }
})();

function fotoAJpgFile(src, nombre = "invitacion.jpg") {
  if (!src || !/^(data:image\/|https:\/\/)/i.test(src)) return Promise.resolve(null);
  return new Promise((ok) => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = im.naturalWidth || im.width;
        c.height = im.naturalHeight || im.height;
        const g = c.getContext("2d");
        g.fillStyle = "#ffffff";
        g.fillRect(0, 0, c.width, c.height);
        g.drawImage(im, 0, 0);
        c.toBlob((blob) => {
          if (!blob) return ok(null);
          ok(new File([blob], nombre, { type: "image/jpeg" }));
        }, "image/jpeg", 0.9);
      } catch (e) {
        ok(null);
      }
    };
    im.onerror = () => ok(null);
    im.src = src;
  });
}

export async function enviarPorWhatsapp({ foto, texto, titulo }) {
  const abrirTexto = () => window.open("https://wa.me/?text=" + encodeURIComponent(texto), "_blank");

  if (!foto || !soportaArchivos) {
    abrirTexto();
    return;
  }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(texto).catch(() => {});
  }

  const file = await fotoAJpgFile(foto, "invitacion.jpg");
  if (!file || !navigator.canShare({ files: [file] })) {
    abrirTexto();
    return;
  }

  try {
    await navigator.share({
      files: [file],
      title: titulo || "Invitación",
      text: texto
    });
  } catch (e) {
    if (e && e.name === "AbortError") return;
    abrirTexto();
  }
}

export async function descargarPortada(foto, nombreArchivo = "portada.jpg") {
  const file = await fotoAJpgFile(foto, nombreArchivo);
  if (!file) return false;
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombreArchivo;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return true;
          }
