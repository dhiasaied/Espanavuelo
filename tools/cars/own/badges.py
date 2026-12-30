"""Raised metal on the bonnet, boot, steering wheel and centre caps. Coordinates on each badge run right and up."""
import numpy as np
from body_make import box_line, crease, drawn, grid, join


WORD = [
    [[(0, 1), (1.55, 1)], [(.775, .96), (.775, 0)]],
    [[(0, y), (1.48, y)] for y in (0, .5, 1)],
    [[(1.48, 1), (.12, 1), (0, .91), (0, .6), (.12, .5), (1.36, .5), (1.48, .4), (1.48, .1), (1.36, 0), (0, 0)]],
    [[(0, 1), (0, 0), (1.4, 0)]],
    [[(0, 0), (0, .5), (1.45, .5), (1.45, 0)], [(0, 1), (1.45, 1)]]
]
OVAL = [(0, .2), (0, .8), (.2, 1), (.78, 1), (.98, .8), (.98, .2), (.78, 0), (.2, 0), (0, .2)]
DUAL = [
    [[(0, 0), (0, 1), (.72, 1), (.98, .76), (.98, .24), (.72, 0), (0, 0)]],
    [[(0, 1), (0, .18), (.18, 0), (.8, 0), (.98, .18), (.98, 1)]],
    [[(0, 0), (.49, 1), (.98, 0)], [(.25, .39), (.74, .39)]], [[(0, 1), (0, 0), (.98, 0)]], [],
    [[(0, 0), (0, 1), (.49, .43), (.98, 1), (.98, 0)]], [OVAL],
    [[(0, 1), (.98, 1)], [(.49, 1), (.49, 0)]], [OVAL],
    [[(0, 0), (0, 1), (.8, 1), (.98, .86), (.98, .58), (.8, .45), (0, .45)], [(.53, .45), (.98, 0)]]
]


def letters(glyphs, height, spacing, surface):
    section = box_line(.12 * height, .16 * height, .03 * height, 1)
    pieces = []
    for i, strokes in enumerate(glyphs):
        for stroke in strokes:
            x, y = np.array(stroke).T
            x = (i - (len(glyphs) - 1) / 2) * spacing + (x - (.74 if glyphs is WORD else .49)) * height
            same = stroke[0] == stroke[-1]
            path = surface(x, (y - .5) * height)
            pieces.append(drawn(path[:-1] if same else path, section, (0, 0, 1), closed=same))
    return join(*pieces)


def emblem(width, surface):
    """The two curved wings and the separate strip above them, on a surface facing local +z."""
    pieces = []
    for sign in (-1, 1):
        x = np.linspace(0, .5, 9)
        top = .48 - .46 * x ** 2
        for a, b, c in ((x, top, top - .052),
                        (np.array([0, .064, .14, .22, .30, .36, .41, .47]),
                         np.array([.301, .39, .382, .37, .349, .332, .315, .291]),
                         np.array([-.52, .23, .257, .254, .237, .202, .228, .285]))):
            layers = [surface(sign * a * width, y * width, h * width) for y, h in ((c, -.011), (c, .013), (b, .013), (b, -.011))]
            pieces.append(grid(layers, flip=sign > 0))
    return join(*pieces)


def badges(car):
    import body_form as B
    from body_lamps import end

    def bonnet(x, v, h):
        z = v - 2.122
        lo, hi = np.full_like(z, .6), np.full_like(z, .9)
        for _ in range(14):
            y = (lo + hi) / 2
            inside = B.body(np.c_[x, y, z]) < 0
            lo[inside], hi[~inside] = y[inside], y[~inside]
        return np.c_[-x, hi + .0013 + h, z]

    car.add('body', 'chrome', emblem(.106, bonnet),
            letters(WORD, .032, .104, lambda x, y: end(x, .909 + y, 1, -.002)))
    border = box_line(.125, .051, .002, 2)
    def burst(points, depth):
        x, y = points.T
        return end(.498 + x, .714 + y, 1, -depth)
    car.add('body', 'chrome', drawn(burst(border, .002), box_line(.002, .003), (0, 0, 1), closed=True))
    u = np.linspace(-.062, .062, 12)
    car.add('body', 'gap', grid([burst(np.c_[u, np.full_like(u, y)], .0015) for y in (-.025, 0, .025)], flip=True))
    a = np.arange(48) * np.pi / 24
    edge = np.c_[np.cos(a), np.sin(a)]
    edge /= np.max(np.abs(edge), axis=1)[:, None]
    edge *= (.061, .024)
    rays = np.array([edge * (.16 + .14 * np.sin(7 * a)[:, None]), edge, edge * .61 + np.roll(edge, -1, axis=0) * .39])
    points = burst(rays.reshape(-1, 2), .003).reshape(3, len(a), 3)
    for i, mat in enumerate(('steel', 'chrome', 'lamp_housing')):
        rows = points[:, i::3].transpose(1, 0, 2).reshape(-1, 3)
        car.add('body', mat, crease(rows, np.arange(len(rows)).reshape(-1, 3)))
