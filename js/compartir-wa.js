export function enviarPorWhatsapp({ texto }) {
  window.open("https://wa.me/?text=" + encodeURIComponent(texto), "_blank");
}

export function descargarPortada(foto, nombreArchivo = "portada.jpg") {
  if (!foto || !/^(data:image\/|https:\/\/)/i.test(foto)) return Promise.resolve(false);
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
          if (!blob) return ok(false);
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = nombreArchivo;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 10000);
          ok(true);
        }, "image/jpeg", 0.9);
      } catch (e) { ok(false); }
    };
    im.onerror = () => ok(false);
    im.src = foto;
  });
}
