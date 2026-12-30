"""MITECO SNCZI flood extents. Blank pixels are not evidence of safety."""
import numpy as np
from PIL import Image

import city
from atlas import coordinates, grid, save


def floods(src, out):
    info = grid(8)
    result = np.zeros((info['nz'], info['nx']), np.uint8)
    for bit, name in enumerate(('FluvialT10', 'FluvialT100', 'FluvialT500', 'MarinaT100', 'MarinaT500')):
        image = Image.open(src/(name+'.png'))
        if image.size != (2048, 2304) or image.mode != 'RGBA':
            raise ValueError(f'Unexpected WMS image for {name}')
        wet = np.asarray(image.getchannel('A')) >= 128
        if wet.all() or not wet.any():
            raise ValueError(f'No extent in {name}')
        for rows, x, z in coordinates(8):
            u = ((city.LON0 + x/city.KX - 2.045)*2048/.195).astype(int)
            v = ((41.475 - city.LAT0 + z/city.KZ)*2304/.165).astype(int)
            result[rows] |= wet[v, u].astype(np.uint8) << bit
        print(name, np.count_nonzero(result & (1 << bit)))
    save(out, 'flood', **info, values=result)
