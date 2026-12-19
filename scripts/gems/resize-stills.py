"""Writes the smaller gem stills used through srcset (public/gems/<gem>-<shards>-<px>.webp).

The 640 px renders are only needed for the big home tile; lists and the collection show gems at
20-76 CSS px, so phones were downloading ~25 KB per gem where ~3-6 KB is enough.
Re-run after re-rendering the stills: python3 scripts/gems/resize-stills.py (needs Pillow).
"""
import glob
import os
import re

from PIL import Image

root = os.path.join(os.path.dirname(__file__), "..", "..", "public", "gems")
for src in sorted(glob.glob(os.path.join(root, "*.webp"))):
    if not re.search(r"-[0-3]\.webp$", src):
        continue
    im = Image.open(src)
    for px in (160, 320):
        out = src.replace(".webp", f"-{px}.webp")
        im.resize((px, px), Image.LANCZOS).save(out, "WEBP", quality=86, method=6)
print("done")
