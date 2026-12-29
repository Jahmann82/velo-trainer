# Credits / Lizenzen (Velo-Trainer Fantasie-Gfx)

Alle gelisteten Assets sind **CC0** (Public Domain). Keine Skeku- oder Street-View-Assets.

## Texturen
Siehe `assets/tex/LICENSE.md` – u. a.:
- Poly Haven: asphalt_02, rock_boulder_dry, bark_brown_02, forest_leaves_03, rock_face_03, kloppenheim_06_puresky (HDRI)
- ambientCG: Grass001 und weitere Bodenmaterialien
- Fantasie-1024-Karten als **WebP** (max 1024), im Service-Worker precacht

## 3D-Modelle
Siehe `assets/models/LICENSE.md` – u. a.:
- Quaternius Ultimate Stylized Nature (Kiefern, Büsche, Gras, Felsen)
- Poly Haven: fern_02, shrub_*, rock_face_01/02, rock_09

## Runtime-Bibliotheken (lokal unter `vendor/`, keine CDN-Laufzeit)
- [three.js](https://threejs.org/) – MIT
- [pmndrs/postprocessing](https://github.com/pmndrs/postprocessing) – MIT (`vendor/postprocessing/build/index.js`, nur eine ESM-Variante)
- [N8AO](https://github.com/N8python/n8ao) – MIT (`vendor/n8ao/dist/N8AO.js`)
- Three.js Examples: `RGBELoader`, `Pass.js` (`vendor/jsm/`)

## Laden / Offline
- Ultra-Postprocessing (N8AO + ACES + SMAA) nur bei `q3d===3`, lazy per `import()`; SW precacht die ESM-Module für Offline
- Fantasie-Texturen und HDRI werden nur für Wald/Canyon geladen; fehlende Precache-Treffer fallen auf Netzwerk/`caches.match` zurück
