const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const fichier = path.join(__dirname, "..", "build", "icon.png");
const png = fs.readFileSync(fichier);
console.log("signature ok:", png.subarray(0, 8).toString("hex") === "89504e470d0a1a0a");

let offset = 8;
const morceaux = {};
while (offset < png.length) {
  const longueur = png.readUInt32BE(offset);
  const type = png.toString("ascii", offset + 4, offset + 8);
  morceaux[type] = png.subarray(offset + 8, offset + 8 + longueur);
  offset += 12 + longueur;
}
const largeur = morceaux.IHDR.readUInt32BE(0);
const hauteur = morceaux.IHDR.readUInt32BE(4);
console.log("dimensions:", largeur, "x", hauteur, "profondeur", morceaux.IHDR[8], "type", morceaux.IHDR[9]);

const brut = zlib.inflateSync(morceaux.IDAT);
const octets = (largeur * 4 + 1) * hauteur;
let pixels = Buffer.alloc(largeur * hauteur * 4);
for (let y = 0; y < hauteur; y += 1) {
  brut.copy(pixels, y * largeur * 4, y * (largeur * 4 + 1) + 1, y * (largeur * 4 + 1) + 1 + largeur * 4);
}
console.log("taille decompressee ok:", brut.length === octets);

const lignes = 32;
const colonnes = 64;
const rampe = " .:-=+*#%@";
let apercu = "";
for (let l = 0; l < lignes; l += 1) {
  for (let c = 0; c < colonnes; c += 1) {
    const x = Math.floor(((c + 0.5) / colonnes) * largeur);
    const y = Math.floor(((l + 0.5) / lignes) * hauteur);
    const o = (y * largeur + x) * 4;
    const a = pixels[o + 3];
    if (a < 40) {
      apercu += " ";
      continue;
    }
    const luminance = (pixels[o] * 0.3 + pixels[o + 1] * 0.59 + pixels[o + 2] * 0.11) / 255;
    const sombre = luminance < 0.45;
    apercu += sombre ? "O" : rampe[Math.min(rampe.length - 1, Math.round(luminance * (rampe.length - 1)))];
  }
  apercu += "\n";
}
console.log(apercu);

let transparents = 0;
let blancs = 0;
for (let i = 0; i < largeur * hauteur; i += 1) {
  const o = i * 4;
  if (pixels[o + 3] < 40) transparents += 1;
  else if (pixels[o] > 240 && pixels[o + 1] > 240 && pixels[o + 2] > 240) blancs += 1;
}
console.log("coins transparents:", ((transparents / (largeur * hauteur)) * 100).toFixed(1) + "%");
console.log("pixels blancs (moniteur):", ((blancs / (largeur * hauteur)) * 100).toFixed(1) + "%");
