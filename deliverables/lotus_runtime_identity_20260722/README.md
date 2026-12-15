# LOTUS Runtime Identity

Canonical Lotus logo and VI package, version `2026-07-22`.

## Source of truth

- `asset-manifest.json` is the machine-readable identity contract.
- `animation/lotus-runtime-wordmark-master.json` is the Lottie master.
- `tools/build-lotus-wordmark-lottie.mjs` rebuilds the animation.
- `tools/build-static-assets.mjs` rebuilds the static SVG and application artwork.
- `tools/render-png-assets.mjs` rasterizes the SVG outputs.
- `tools/write-manifest.mjs` records hashes and canonical usage paths.

## Visual contract

| Token | Value | Role |
| --- | --- | --- |
| Ink | `#0A0B0D` | Runtime surface, dark UI, app icon |
| Paper | `#F6F6F4` | Wordmark on dark surfaces, documents |
| Sync Green | `#7BCA71` | Kernel, state, verification, active signal |

The identity is a pure geometric wordmark. The green square kernel inside `O` is an independent shape and can be animated without redrawing the letters.

## Build

From this directory:

```powershell
node tools/build-lotus-wordmark-lottie.mjs
node tools/build-static-assets.mjs
$env:CODEX_NODE_MODULES = "C:\path\to\bundled\node_modules"
node tools/render-png-assets.mjs
node tools/write-manifest.mjs
```

The previous `toni_lotus_visual_system_20260618` package remains in the repository as an archived historical delivery. It is no longer the current brand source.
