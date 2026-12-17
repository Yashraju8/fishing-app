"""Cut a fish out of its photo for the Phase 6 fish grid.

Usage: python3 -I pipeline/cutout.py <in> <out.png> [--turn DEG] [--white] [--crop L,T,R,B]
  default  rembg with the isnet-general-use model
  --crop   crop the source first, in source pixels (to leave out a hand or pliers)
  --white  flood-fill a plain white/light background from the edges instead (for museum shots and old plates)
Then keeps only the largest connected part (drops lures, hands, second fish that don't touch) and trims to it.
"""
import argparse
import sys

import numpy as np
from PIL import Image
from scipy import ndimage


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument('src')
    ap.add_argument('out')
    ap.add_argument('--turn', type=float, default=0.0)
    ap.add_argument('--white', action='store_true')
    ap.add_argument('--crop', type=lambda v: tuple(int(x) for x in v.split(',')))
    a = ap.parse_args(argv)
    src, out = a.src, a.out
    img = Image.open(src).convert('RGB')
    if a.crop:
        img = img.crop(a.crop)
    if a.turn:
        img = img.rotate(-a.turn, expand=True, resample=Image.BICUBIC, fillcolor=(255, 255, 255))
    if a.white:
        rgb = np.asarray(img).astype(np.int16)
        light = (rgb.min(axis=2) > 215) & ((rgb.max(axis=2) - rgb.min(axis=2)) < 30)
        lab, _ = ndimage.label(light)
        edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
        bg = np.isin(lab, list(edge))
        alpha = np.where(bg, 0, 255).astype(np.uint8)
        alpha = ndimage.binary_opening(alpha > 0, iterations=1).astype(np.uint8) * 255
        rgba = np.dstack([np.asarray(img), alpha])
    else:
        from rembg import new_session, remove
        rgba = np.asarray(remove(img, session=new_session('isnet-general-use')))
    alpha = rgba[..., 3].copy()
    mask = alpha > 128
    lab, n = ndimage.label(mask)
    if n == 0:
        sys.exit(f'{src}: nothing found')
    if n > 1:
        sizes = ndimage.sum(mask, lab, range(1, n + 1))
        keep = ndimage.binary_dilation(lab == int(np.argmax(sizes)) + 1, iterations=3)
        alpha[~keep] = 0
    ys, xs = np.nonzero(alpha > 8)
    pad = 4
    y0, y1 = max(ys.min() - pad, 0), min(ys.max() + pad + 1, alpha.shape[0])
    x0, x1 = max(xs.min() - pad, 0), min(xs.max() + pad + 1, alpha.shape[1])
    result = np.dstack([rgba[..., :3], alpha])[y0:y1, x0:x1]
    Image.fromarray(result.astype(np.uint8), 'RGBA').save(out)


if __name__ == '__main__':
    main(sys.argv[1:])
