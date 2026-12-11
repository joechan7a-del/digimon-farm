#!/usr/bin/env python3
import base64
from pathlib import Path

root = Path(__file__).parent
src = root / "src"

template = (src / "template.html").read_text(encoding="utf-8")
css = (src / "styles.css").read_text(encoding="utf-8")
atlas_b64 = "data:image/png;base64," + base64.b64encode((src / "virus_busters_atlas.png").read_bytes()).decode("ascii")

js_files = [
    "audio.js",
    "digimon-data.js",
    "world-sprites.js",
    "sprite-importer.js",
    "game-engine.js",
    "ui.js",
]
js_combined = "\n\n".join(
    f"// === {name} ===\n" + (src / name).read_text(encoding="utf-8")
    for name in js_files
).replace("__VIRUS_BUSTERS_ATLAS_B64__", atlas_b64)

out = template.replace("/* __INLINE_CSS__ */", css).replace("/* __INLINE_JS__ */", js_combined)
(root / "index.html").write_text(out, encoding="utf-8")
print(f"Built {root / 'index.html'} ({len(out):,} bytes, atlas b64={len(atlas_b64):,})")
