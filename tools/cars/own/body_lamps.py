"""Light guides and optical parts, in metres in the car frame."""
import numpy as np
import body_form as B
from body_make import box_line, crease, drawn, mirrored, placed, turned


def end(x, y, sign, depth=0):
    """Meet the nose (-1) or tail (+1) along z. x and y must lie inside its silhouette."""
    x, y = np.broadcast_arrays(x, y)
    p = np.c_[x.ravel(), y.ravel(), x.ravel()]
    lo, hi = np.full(len(p), 1.45), np.full(len(p), 2.40)
    for _ in range(17):
        d = (lo + hi) / 2
        p[:, 2] = sign * d
        inside = B.body(p) < 0
        lo[inside], hi[~inside] = d[inside], d[~inside]
    p[:, 2] -= sign * depth
    return p


def guide(points, sign, depth, step):
    """Follow the opening around a corner using the same angular coordinates as the lens cut."""
    points = np.array(points)
    t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(points, axis=0), axis=1))]
    u = np.unique(np.r_[t, np.arange(0, t[-1], step)])
    angle, y = (np.interp(u, t, p) for p in points.T)
    ray = np.c_[np.sin(angle), np.zeros_like(y), sign * np.cos(angle)]
    centre = np.c_[np.zeros_like(y), y, np.full_like(y, 1.25 * sign)]
    lo, hi = np.full_like(y, .5), np.full_like(y, 1.45)
    for _ in range(16):
        d = (lo + hi) / 2
        inside = B.body(centre + ray * d[:, None]) < 0
        lo[inside], hi[~inside] = d[inside], d[~inside]
    return centre + ray * (lo - depth)[:, None]


def turn(shell, piece):
    shell.car.add('body', 'light_turn_r', piece)
    shell.car.add('body', 'light_turn_l', mirrored(piece))


def housing(shell, piece, offset):
    """A bucket under the transparent face. The edge of its lip follows the lens opening exactly."""
    v = piece.V - piece.N * .002
    back = piece.V + offset
    a, b = piece.edge.T
    n = len(v)
    shell.pair('lamp_housing', crease(np.vstack([v, back]), np.vstack([np.c_[a, b, a + n], np.c_[b, b + n, a + n], piece.T + n])))


def projectors(shell):
    for x, y, size in ((.614, .702, .52), (.684, .712, .56)):
        z = end(x, y, -1, .066)[0, 2]
        def ring(mat, profile, count=28):
            part = turned(np.array(profile) * size * .001, count)
            shell.pair(mat, placed(part, (x, y, z), (.16, .08, -1)))
        ring('lamp_housing', [(36, -103), (39, -18), (39, 0), (37, 3), (33, 3), (31, -8), (17, -35), (0, -35)])
        ring('chrome', [(37, 2), (36, 4), (34, 4), (32, 2), (30, -5), (28, -11), (23, -18), (13, -24)])
        ring('light_head', [(20, -17), (19, -12), (15, -9), (0, -8)], 20)
        ring('lens_clear', [(26, -11), (25, -5), (21, -1), (14, 2), (7, 3.5), (0, 4)])


def running_light(shell):
    blade = [(.454, .66), (.539, .665), (.655, .673), (.692, .675), (.71, .674), (.73, .668), (.845, .675), (.936, .683), (.975, .69), (1.002, .701), (1.035, .722), (1.105, .78)]
    path = guide(blade, -1, .013, .013 if shell.fine else .06)
    angle, _ = B.NOSE(path)
    thickness = np.interp(angle, [.45, .68, .73, 1.025, 1.11], [.41, .59, .93, 1.22, .58])
    if shell.fine:
        shell.pair('chrome', drawn(path + [0, -.001, .004], box_line(.013, .018, .003, 1), size=thickness))
        shelf = guide([(.443, .65), (.563, .653), (.693, .659), (.732, .657)], -1, .012, .02)
        shell.pair('chrome', drawn(shelf, box_line(.012, .003), size=np.linspace(.52, 1, len(shelf))))
        brow = guide([(.504, .688), (.65, .717), (.82, .748), (1.055, .777)], -1, .026, .016)
        shell.pair('lamp_housing', drawn(brow, box_line(.029, .01, .003, 1)))
        shell.pair('chrome', drawn(brow + [0, -.006, .001], box_line(.016, .002)))
    shell.pair('light_day', drawn(path, box_line(.012, .013, .003, 1), size=thickness))
    path = guide([(.832, .691), (.869, .728), (.91, .758)], -1, .025, .011)
    turn(shell, drawn(path, box_line(.014, .006, .002, 1), (0, 0, -1)))
    if shell.fine:
        shell.pair('amber', drawn(path + [.003, 0, -.006], box_line(.011, .004, .001, 1), (0, 0, -1), size=np.interp(B.NOSE(path)[0], [.83, .871, .91], [.22, 1.16, .64])))
        shell.pair('chrome', drawn(path + [.008, 0, .002], box_line(.002, .004), (0, 0, -1)))


def rear(shell):
    path = guide([(.395, .901), (.528, .914), (.697, .932), (.795, .933), (.829, .928), (.848, .913), (.849, .887), (.833, .835), (.814, .824), (.71, .819), (.628, .818), (.572, .827)], 1, .015, .019 if shell.fine else .061)
    up = np.c_[path[:, 0], np.zeros(len(path)), path[:, 2] - 1.25]
    size = np.minimum(1, np.linspace(.28, 2.45, len(path)))
    if shell.fine:
        shell.pair('lens_red', drawn(path, box_line(.031, .014, .004, 1), up, size=size))
    shell.pair('light_tail', drawn(path + .004 * up, box_line(.021, .011, .002, 1), up, size=size))
    brake = guide([(.721, .875), (.751, .884), (.802, .886)], 1, .017, .009 if shell.fine else .022)
    shell.pair('light_brake', drawn(brake, box_line(.012, .022, .004, 1)))
    if shell.fine:
        for a, b in zip(brake[:-1], brake[1:]):
            shell.pair('lens_red', drawn([a - [0, 0, .01], b - [0, 0, .01]], box_line(.017, .031, .002, 1)))
            shell.pair('chrome', drawn([a + [0, -.013, .001], a + [0, .013, .001]], box_line(.0016, .017), (0, 0, 1)))
    turn(shell, drawn(guide([(.727, .846), (.808, .850)], 1, .013, .011), box_line(.012, .01)))
    shell.pair('light_reverse', drawn(guide([(.67, .836), (.714, .844)], 1, .013, .011), box_line(.012, .010)))
    if shell.fine:
        shell.pair('lens_clear', drawn(guide([(.67, .836), (.72, .845), (.808, .850)], 1, .009, .012), box_line(.013, .014, .002, 1)))
        shell.panel('lens_red', B.reflex, -.0005, 0, lift=-.001)
        shell.pair('lamp_housing', drawn([[.12, .793, 2.255], [.185, .793, 2.255]], box_line(.030, .011, .003, 1)))
        shell.pair('light_day', drawn([[.128, .787, 2.267], [.177, .787, 2.267]], box_line(.010, .004)))
    x = np.linspace(0, .215, 9)
    shell.pair('light_brake', drawn(end(x, 1.112, 1, .035), box_line(.015, .012), caps=False))


def lamps(shell, front):
    if shell.fine:
        cover = shell.panel('lamp_cover', front, .0008, 0)
        x, y, z = cover.V.T
        depth = np.clip((-z - 1.58) * .54, .018, .31)
        housing(shell, cover, np.c_[-.09 * (x / .88) ** 4, np.full(len(x), -.009), depth])
        projectors(shell)
        cover = shell.panel('lamp_cover', B.tail_lamp, .0008, 0)
        housing(shell, cover, -.041 * cover.N)
    else:
        for shape in (front, B.tail_lamp):
            cover = shell.panel('lamp_cover', shape, -.002, 0)
            housing(shell, cover, -.028 * cover.N)
        for x, y in ((.636, .703), (.717, .716)):
            centre = end(x, y, -1)[0]
            axis = shell.skin.normal(centre[None])[0]
            lens = turned([(.024, -.005), (.018, .003), (0, .006)], 12)
            shell.pair('light_head', placed(lens, centre - axis * .012, axis))
    running_light(shell)
    rear(shell)
