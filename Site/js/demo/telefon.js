// Canlı demonun teknisyen telefonu görünümü. (Task 8'de dolacak.)

if (typeof require !== "undefined") Object.assign(globalThis, require("../yardimci.js"), require("./kurallar.js"));

var telefonEkrani = null;

function telefonSifirla() {
  telefonEkrani = { pencere: null };
}

function telefonCiz(kok) {
  kok.innerHTML = '<p class="soluk">Teknisyen telefonu görünümü hazırlanıyor.</p>';
}

function telefonEylem() {}
function telefonFormu() {}
function telefonGirisi() {}

if (typeof module !== "undefined") module.exports = {};
