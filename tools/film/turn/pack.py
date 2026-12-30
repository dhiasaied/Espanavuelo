# Makes the plates of the last shot ready for the engine: uv run --with numpy,pillow,scipy tools/film/turn/pack.py <from> <to>
# The city goes out of focus as a lens would do it, pictures with holes keep their colour under the edge, and what shines gets a glow of its own.
import sys, os, json, shutil
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, distance_transform_edt
from scipy.signal import oaconvolve
A, B = sys.argv[1:3]; [os.makedirs(f'{B}/{d}', exist_ok=True) for d in ('bird', 'near', 'ride')]; read = lambda f, m='RGBA': np.asarray(Image.open(f'{A}/{f}').convert(m)).astype('f4') / 255
def save(a, f, q=93): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('u1')).save(f'{B}/{f}', quality=q, method=4, exact=True)
def holes(f, out, q=93):
    a = read(f); i = distance_transform_edt(a[..., 3] < .5, return_distances=False, return_indices=True) if (a[..., 3] < .5).any() else None
    if i is not None: thin = a[..., 3] < .02; a[..., :3][thin] = a[..., :3][i[0], i[1]][thin]
    save(a, out, q); return a
c = read('city.png', 'RGB') ** 2.2; c = c / (1.045 - c); R = 9; y, x = np.mgrid[-R:R + 1, -R:R + 1]; r = np.hypot(x, y); d = np.clip(R + .5 - r, 0, 1) * (1 + .5 * (r / R) ** 4); d /= d.sum(); c = np.stack([oaconvolve(np.pad(c[..., k], R, 'edge'), d, 'valid') for k in range(3)], -1); c = np.maximum(c, 0); save((1.045 * c / (1 + c)) ** (1 / 2.2), 'city.webp', 95)
a = holes('room.png', 'room.webp'); a = np.asarray(Image.fromarray((a * 255).astype('u1')).resize((1920, 1080), Image.BOX)).astype('f4') / 255; l = a[..., :3] ** 2.2 * a[..., 3:]; hot = np.maximum(l - .62, 0) * (l.max(-1, keepdims=True) > .7); g = sum(k * gaussian_filter(hot, (s, s, 0)) for s, k in ((4, .55), (14, .8), (42, 1.1))) * np.array([1, .66, .36]); save(np.maximum(g, 0) ** (1 / 2.2), 'glow.webp', 95)
T = json.load(open(A + '/bird/bird.json')); n = 0
for i in range(T['poses']):
    for d in ('bird', 'near'):
        if os.path.exists(f'{A}/{d}/{i}.png'): holes(f'{d}/{i}.png', f'{d}/{i}.webp', 92); n += 1
T['ride'] = len(os.listdir(A + '/ride'))
for f in os.listdir(A + '/ride'): shutil.copy(f'{A}/ride/{f}', f'{B}/ride/{f}')
json.dump(T, open(B + '/bird.json', 'w')); shutil.copy(A + '/places.json', B); print(n, 'of', T['poses'], 'poses')
