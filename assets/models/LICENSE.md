# 3D-Modelle (CC0 / frei)

## Poly Haven (CC0 1.0 Universal)
Quelle: https://polyhaven.com/ (glTF 1k)

- `fern_02` – Farn
- `shrub_03`, `shrub_04` – Sträucher
- `rock_09` – Felsbrocken
- `rock_face_01`, `rock_face_02` – Felswände

## Quaternius Ultimate Stylized Nature (CC0 1.0)
Quelle: https://quaternius.com/ (FBX → glTF, Texturen verkleinert)

- `quaternius/PineTree_*.glb`, `Bush*.glb`, `Grass_Large.glb`, `Plant_1.glb`, `Rock_*.glb`
- `quaternius/textures/*`
- Fantasie-RawShader-LOD (`src/js/32b-fan-pine-lod.js`): dezimierte PineTree_1/3-Geometrie, erzeugt mit `tools/gen-fan-pine-lod.js`

## Gotthard / GPX (CC0 1.0)
- Live-Laden via `GLTFLoader` aus `quaternius/PineTree_*.glb` (v0.16.130 Overlay)
- `pine_quaternius_1.glb`, `pine_quaternius_2.glb` – Quaternius Ultimate Nature Pack (PineTree)
- Eingebettetes Mesh in `src/js/32-gfx-gpx.js` (`GFXGPX_PINE_*` / `GFXGPX_PINE2_*`) – dieselben Quaternius-Meshes, für Chunk-spr3 bakiert
- `pine_cc0.glb` – Kenney Nature Kit `tree_pineRoundA.glb` (Legacy)

## Hi-Gfx see/coast/alp (CC0 1.0)
| Dateien | Quelle |
|---|---|
| `house_a.glb`–`house_f.glb`, `chalet_a.glb`–`chalet_c.glb` | Eigene Meshes für IndoorWatt. Texturen CC0: Poly Haven plastered_wall, roof_07, wood_cabinet_worn_long |
| `assets/tex/hi_imp_a_1024.webp`, `hi_imp_b_1024.webp` | Impostoren aus Poly-Haven-Modellen, siehe `assets/tex/LICENSE.md` |

Keine Assets von Skeku oder Street View.
