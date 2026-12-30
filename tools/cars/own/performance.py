import numpy as np
import body_form as B
from body_make import grid, lid
from body_skin import ss


def spoiler(shell):
    x = np.r_[np.linspace(0, .57, 19 if shell.fine else 7), .603, .627, .64, .646]
    t = x / x[-1]
    taper = 1 - .34 * t ** 3 - .52 * ss(.94, 1, t)
    z = 2.238 - .021 * t ** 3
    for _ in range(5): z = 2.238 - .021 * t ** 3 + B.bend(x, z)
    p = np.c_[x, np.full(len(x), 1.04), z]
    for _ in range(8): p[:, 1] -= B.body(p)
    section = [(-.056, -.005), (-.056, .001), (-.048, .005), (-.012, .012), (.033, .027), (.062, .034), (.067, .033), (.067, .028), (.049, .016), (.023, -.006)]
    if not shell.fine: section = [section[i] for i in (0, 2, 4, 6, 8, 9)]
    tail = np.array([p + np.c_[x * 0, h * taper + .005 * t ** 2, d * taper] for d, h in section]).transpose(1, 0, 2)
    shell.pair('carbon', grid(tail, around=True, flip=True, sharp=36), lid(tail[-1], (1, 0, 0)))
