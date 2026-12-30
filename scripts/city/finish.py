"""Adds the glow to the night picture and writes the files the site loads.
python3 scripts/city/finish.py <render folder> <output folder>"""
import sys, os, shutil, cv2, numpy as np
src, dst = sys.argv[1:3]; os.makedirs(dst, exist_ok=True)
read = lambda n: cv2.imread(f"{src}/{n}.png").astype(np.float32) / 255
day, night, glow, info = (read(n) for n in ("day", "night", "glow", "map"))
k = day.shape[1] / 4096
g = np.power(glow, 2.2) * 1.6
halo = sum(w * cv2.GaussianBlur(g, (0, 0), s * k) for s, w in ((5, .30), (16, .26), (52, .18)))
lit = np.power(night, 2.2) + g + halo
soft = np.where(lit <= .72, lit, .72 + .28 * np.tanh((lit - .72) / .28))
night = np.power(np.clip(soft, 0, 1), 1 / 2.2)
for name, im in (("city-light", day), ("city-dark", night)):
    cv2.imwrite(f"{dst}/{name}.webp", (im * 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 82])
shutil.copy(f"{src}/city-movers.bin", dst)
small = cv2.resize((info * 255).round().astype(np.uint8), None, fx=.5, fy=.5, interpolation=cv2.INTER_NEAREST)
cv2.imwrite(f"{dst}/city-map.webp", small, [cv2.IMWRITE_WEBP_QUALITY, 101])
print({f: os.path.getsize(f"{dst}/{f}") // 1024 for f in sorted(os.listdir(dst))})
