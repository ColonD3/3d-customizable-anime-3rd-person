# Unshaded Physics Sandbox

A zero-build browser prototype for the first pass of the 3D sandbox we discussed:

- unshaded renderer
- controllable sphere
- rigid-body physics interactions
- preset box and cylinder obstacles
- renderer separated from world setup so a fancier lighting pass can come later

## Run it

From `/Users/toby/Documents/unshaded-physics-sandbox`:

```bash
python3 -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000) in a browser.

## Notes

- This prototype uses CDN-hosted ES modules for `three` and `cannon-es`, so the browser needs internet access even though the project itself has no build step.
- The first renderer is intentionally simple. All scene bodies are created in [src/world.js](/Users/toby/Documents/unshaded-physics-sandbox/src/world.js), and the current renderer adapter lives in [src/renderers/unlitRenderer.js](/Users/toby/Documents/unshaded-physics-sandbox/src/renderers/unlitRenderer.js).
- That split is the groundwork for later upgrades like lit materials, texture presets, normal maps, or SSGI without rewriting the sandbox logic.
