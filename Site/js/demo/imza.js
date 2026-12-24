// Ekranda imza: müşteri parmağıyla ya da fareyle tuvale imza atar (Pointer Events).
// oncekiImza verilirse (yeniden çizimden önce alınmış resim) tuvale geri çizilir; imza kaybolmaz.

function imzaAlaniKur(canvas, oncekiImza) {
  const oran = window.devicePixelRatio || 1;
  const boyut = canvas.getBoundingClientRect();
  canvas.width = Math.round(boyut.width * oran);
  canvas.height = Math.round(boyut.height * oran);
  const kalem = canvas.getContext("2d");
  kalem.scale(oran, oran);

  // Beyaz zemin: imza resmi koyu sayfada da, kâğıt formda da okunur.
  function zeminiBoya() {
    kalem.fillStyle = "#ffffff";
    kalem.fillRect(0, 0, boyut.width, boyut.height);
    kalem.lineWidth = 2.5;
    kalem.lineCap = "round";
    kalem.lineJoin = "round";
    kalem.strokeStyle = "#1a110a";
  }
  zeminiBoya();

  let bos = true;
  let ciziyor = false;
  if (oncekiImza) {
    bos = false;
    const resim = new Image();
    resim.onload = () => kalem.drawImage(resim, 0, 0, boyut.width, boyut.height);
    resim.src = oncekiImza;
  }

  function nokta(olay) {
    const kutu = canvas.getBoundingClientRect();
    return [olay.clientX - kutu.left, olay.clientY - kutu.top];
  }

  canvas.addEventListener("pointerdown", (olay) => {
    olay.preventDefault();
    canvas.setPointerCapture(olay.pointerId);
    ciziyor = true;
    bos = false;
    const [x, y] = nokta(olay);
    kalem.beginPath();
    kalem.moveTo(x, y);
    kalem.lineTo(x + 0.1, y + 0.1);
    kalem.stroke();
  });
  canvas.addEventListener("pointermove", (olay) => {
    if (!ciziyor) return;
    const [x, y] = nokta(olay);
    kalem.lineTo(x, y);
    kalem.stroke();
  });
  const bitir = () => {
    ciziyor = false;
  };
  canvas.addEventListener("pointerup", bitir);
  canvas.addEventListener("pointercancel", bitir);

  return {
    bosMu: () => bos,
    temizle: () => {
      zeminiBoya();
      bos = true;
    },
    veri: () => canvas.toDataURL("image/png"),
  };
}

if (typeof module !== "undefined") module.exports = { imzaAlaniKur };
