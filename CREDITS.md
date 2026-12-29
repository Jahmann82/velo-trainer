# Credits / Lizenzen (Velo-Trainer Fantasie-Gfx)

Alle gelisteten Assets sind **CC0** (Public Domain). Keine Skeku- oder Street-View-Assets.

## Texturen
Siehe `assets/tex/LICENSE.md` – u. a.:
- Poly Haven: asphalt_02, rock_boulder_dry, bark_brown_02, forest_leaves_03, rock_face_03, kloppenheim_06_puresky (HDRI)
- ambientCG: Grass001 und weitere Bodenmaterialien

## 3D-Modelle
Siehe `assets/models/LICENSE.md` – u. a.:
- Quaternius Ultimate Stylized Nature (Kiefern, Büsche, Gras, Felsen)
- Poly Haven: fern_02, shrub_*, rock_face_01/02, rock_09

## Runtime-Bibliotheken (lokal unter `vendor/`, keine CDN-Laufzeit)
- [three.js](https://threejs.org/) – MIT
- [pmndrs/postprocessing](https://github.com/pmndrs/postprocessing) – MIT (`vendor/postprocessing/`)
- [N8AO](https://github.com/N8python/n8ao) – MIT (`vendor/n8ao/`)
- Three.js Examples: `RGBELoader`, `EffectComposer`, `UnrealBloomPass` (`vendor/jsm/`)

## Kompression / Laden
- Texturen als JPEG 1K (KTX2-Pipeline optional; derzeit JPEG+Mipmaps)
- GLTF wie geliefert (Draco/Meshopt sofern in Quelle vorhanden)
- Fantasie-Texturen und HDRI werden nur für Wald/Canyon lazy geladen
