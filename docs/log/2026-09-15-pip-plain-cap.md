# Pip's plain blue cap

Removed the gold side-star drawing from `hat()` in `tools/pip_refinement_art.py`.
Rebuilt all 15 frames, layered Aseprite sources, comparison/walk previews, production
exports and game bundle with `python tools/build_pip_refinement.py --production`.
The existing blue fabric and brim now show through where the emblem was drawn.
Also removed the floating Star Guard ready icon beside his hat in `render.js`,
which appeared as a second oversized hat star. Guard mechanics are unchanged.

Verification: build palette/margin/animation/Aseprite roundtrip checks passed;
`npm run check` passed (20/20 runtime suites, 9 Python and 4 Node tooling tests).
Browser suites `pip_production` and `hero_density` passed, seed `meadow`.
Opened report `scratch/tests/2026-09-15T11-37-02-581Z-3EVq68/index.html` and
inspected Pip's menu and combat screenshots plus the rebuilt comparison plate.
The cap is plain blue, with its folded shape and outline intact.
