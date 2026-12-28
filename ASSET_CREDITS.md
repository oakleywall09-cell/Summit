# SUMMIT — 3D asset credits

SUMMIT uses CC0 assets. The rider models, pine and boulder scenery, and the alpine detail-model library are bundled locally when the model-vendor workflows complete. The game does not need to fetch those scenery models from a third-party CDN at runtime.

## Pine Sapling Small
- Original asset: Poly Haven, model by Rob Tuytel.
- License: CC0 1.0.
- Runtime glTF: https://cdn.codexve.cn/polyhaven-pine-sapling-small/model/pine_sapling_small_1k.gltf
- Asset information and license: https://codexve.cn/en/asset/polyhaven-pine-sapling-small/
- The asset page identifies the model as CC0 and permits modification and redistribution.

## Boulder 01
- Original asset: Poly Haven, model by Rico Cilliers, Greg Zaal and Jenelle van Heerden.
- License: CC0 1.0.
- Runtime glTF: https://cdn.codexve.cn/boulder-01/model/boulder_01_1k.gltf
- Asset information and license: https://codexve.cn/en/asset/boulder-01/
- The asset page identifies the model as CC0 and permits modification and redistribution.

## Snowboarder Character
- Source: Mint, Snowboarder Character.
- License: CC0 1.0 Universal.
- Bundled path: `assets/models/snowboarder-character.glb`
- Source download: https://mint.gg/free-3d-models/download/snowboarder-character.glb
- 19,490 triangles; 1.6 MB; static mesh with embedded textures (not rigged or animated).
- Asset information and license: https://mint.gg/free-3d-models/snowboarder-character

## Skier Character
- Source: Mint, Skier Character.
- License: CC0 1.0 Universal.
- Bundled path: `assets/models/skier-character.glb`
- Source download: https://mint.gg/free-3d-models/download/skier-character.glb
- 19,042 triangles; 1.5 MB; static mesh with embedded textures (not rigged or animated).
- Asset information and license: https://mint.gg/free-3d-models/skier-character

## Notes
- The rider models are loaded from the repository when present, with their public source URLs retained as fallbacks. The GitHub Actions workflow fetches the binary files and commits them to `assets/models/`.
- The Poly Haven tree and boulder models still load from their CDN and require internet access. If any model fails to load, SUMMIT uses lightweight procedural fallback geometry.
- Poly Haven assets are CC0. The Poly Haven API documentation asks products using its live API to identify Poly Haven as the source; these models are being loaded from the listed asset CDN rather than queried through the live API.
