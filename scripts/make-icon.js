const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const TAILLE = 512;
const SS = 3; // supersampling pour l'anticrenelage

function crc32(buffer) {
  let crc = ~0;
  for (let i = 0; i < buffer.length; i += 1) {
    crc ^= buffer[i];
    for (let j = 0; j < 8; j += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return ~crc >>> 0;
}

function morceau(type, donnees) {
  const longueur = Buffer.alloc(4);
  longueur.writeUInt32BE(donnees.length, 0);
  const corps = Buffer.concat([Buffer.from(type, "ascii"), donnees]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(corps), 0);
  return Buffer.concat([longueur, corps, crc]);
}

function encoderPng(rgba, largeur, hauteur) {
  const brut = Buffer.alloc((largeur * 4 + 1) * hauteur);
  for (let y = 0; y < hauteur; y += 1) {
    const debut = y * (largeur * 4 + 1);
    brut[debut] = 0;
    rgba.copy(brut, debut + 1, y * largeur * 4, (y + 1) * largeur * 4);
  }
  const entete = Buffer.alloc(13);
  entete.writeUInt32BE(largeur, 0);
  entete.writeUInt32BE(hauteur, 4);
  entete[8] = 8; // profondeur
  entete[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    morceau("IHDR", entete),
    morceau("IDAT", zlib.deflateSync(brut, { level: 9 })),
    morceau("IEND", Buffer.alloc(0)),
  ]);
}

function melanger(fond, dessus, alpha) {
  return [
    Math.round(fond[0] + (dessus[0] - fond[0]) * alpha),
    Math.round(fond[1] + (dessus[1] - fond[1]) * alpha),
    Math.round(fond[2] + (dessus[2] - fond[2]) * alpha),
  ];
}

const VIOLET_CLAIR = [124, 58, 237];
const VIOLET_FONCE = [49, 10, 101];
const BLANC = [255, 255, 255];

/** Carre a coins arrondis, en coordonnees 0..1. */
function dansCarreArondi(x, y, x0, y0, x1, y1, rayon) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = Math.min(Math.max(x, x0 + rayon), x1 - rayon);
  const cy = Math.min(Math.max(y, y0 + rayon), y1 - rayon);
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= rayon * rayon;
}

/** Ecran d'ordinateur avec son pied : cadre evide, pied et socle. */
function dansMoniteur(x, y) {
  if (dansCarreArondi(x, y, 0.27, 0.32, 0.73, 0.58, 0.03)) return false;
  if (dansCarreArondi(x, y, 0.2, 0.26, 0.8, 0.66, 0.07)) return true;
  const pied = dansCarreArondi(x, y, 0.44, 0.69, 0.56, 0.76, 0.02);
  const socle = dansCarreArondi(x, y, 0.34, 0.76, 0.66, 0.82, 0.03);
  return pied || socle;
}

function dessiner() {
  const grand = TAILLE * SS;
  const pixels = Buffer.alloc(grand * grand * 4);
  for (let py = 0; py < grand; py += 1) {
    const y = (py + 0.5) / grand;
    for (let px = 0; px < grand; px += 1) {
      const x = (px + 0.5) / grand;
      const offset = (py * grand + px) * 4;

      if (!dansCarreArondi(x, y, 0.02, 0.02, 0.98, 0.98, 0.22)) continue;

      const teinte = melanger(VIOLET_FONCE, VIOLET_CLAIR, 0.35 + 0.65 * (1 - y));
      const reflet = dansCarreArondi(x, y, 0.06, 0.06, 0.94, 0.5, 0.18) ? 0.14 : 0;
      let couleur = melanger(teinte, BLANC, reflet);

      if (dansMoniteur(x, y)) couleur = BLANC;

      pixels[offset] = couleur[0];
      pixels[offset + 1] = couleur[1];
      pixels[offset + 2] = couleur[2];
      pixels[offset + 3] = 255;
    }
  }
  return reduire(pixels, grand, TAILLE);
}

function reduire(pixels, grand, taille) {
  const sortie = Buffer.alloc(taille * taille * 4);
  const facteur = grand / taille;
  for (let y = 0; y < taille; y += 1) {
    for (let x = 0; x < taille; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < facteur; sy += 1) {
        for (let sx = 0; sx < facteur; sx += 1) {
          const o = ((y * facteur + sy) * grand + (x * facteur + sx)) * 4;
          const alpha = pixels[o + 3] / 255;
          r += pixels[o] * alpha;
          g += pixels[o + 1] * alpha;
          b += pixels[o + 2] * alpha;
          a += alpha;
        }
      }
      const cible = (y * taille + x) * 4;
      const echantillons = facteur * facteur;
      if (a > 0) {
        sortie[cible] = Math.round(r / a);
        sortie[cible + 1] = Math.round(g / a);
        sortie[cible + 2] = Math.round(b / a);
      }
      sortie[cible + 3] = Math.round((a / echantillons) * 255);
    }
  }
  return sortie;
}

const destination = path.join(__dirname, "..", "build", "icon.png");
fs.mkdirSync(path.dirname(destination), { recursive: true });
fs.writeFileSync(destination, encoderPng(dessiner(), TAILLE, TAILLE));
console.log(`Icone generee : ${destination}`);
