"""Clear-sky exposure over the city height field on 30 July 2024."""
import json
from math import cos, radians, sin

import numpy as np
from PIL import Image, ImageDraw

import city
import land
from atlas import DATA, X, Z, buildings, coordinates, grid, save


def skyline(info):
    terrain = land.load(DATA/'land.json')
    ground = np.empty((info['nz'], info['nx']), np.float32)
    for rows, x, z in coordinates(4):
        ground[rows] = land.heights(terrain, x, z)
    image = Image.new('L', (info['nx']*4, info['nz']*4))
    draw = ImageDraw.Draw(image)
    for _, loops, height, _ in sorted(buildings(), key=lambda b: b[2]):
        if height <= 0:
            continue
        for i, loop in enumerate(loops):
            draw.polygon((loop - [X, Z]).ravel().tolist(), 0 if i else min(255, round(height)))
    return ground + np.asarray(image)[2::4, 2::4]


def lit(surface, hour):
    """Sweep away from the sun, carrying the highest shadow at the next row of pixels."""
    latitude, declination = radians(city.LAT0), radians(18.35)
    angle = radians((hour-14-6.5/60)*15 + city.LON0)
    dx = -cos(declination)*sin(angle)
    dz = sin(latitude)*cos(declination)*cos(angle) - cos(latitude)*sin(declination)
    dy = sin(latitude)*sin(declination) + cos(latitude)*cos(declination)*cos(angle)
    if dy <= 0:
        return np.zeros_like(surface, dtype=bool)
    result = np.empty_like(surface, dtype=bool)
    levels, light = surface, result
    if abs(dx) > abs(dz):
        levels, light, dx, dz = surface.T, result.T, dz, dx
    if dz > 0:
        levels, light = levels[::-1], light[::-1]
    fall, drift = 4*dy/abs(dz), -dx/abs(dz)
    horizon = levels[0].copy()
    light[0] = True
    for j in range(1, len(levels)):
        shift = round(j*drift) - round((j-1)*drift)
        if shift:
            horizon = np.roll(horizon, shift)
            horizon[0 if shift > 0 else -1] = -np.inf
        horizon -= fall
        light[j] = levels[j]+.1 >= horizon
        np.maximum(horizon, levels[j], out=horizon)
    return result


def temperatures(hourly, hour):
    """Estimate apparent °C in building shade and direct sun, using CEST and UTC input."""
    i = hour - 2
    t, humidity, wind, beam, diffuse = [hourly[k][i] for k in ('temperature_2m', 'relative_humidity_2m', 'wind_speed_10m', 'direct_radiation_instant', 'diffuse_radiation_instant')]
    vapour = humidity/100*6.105*np.exp(17.27*t/(237.7+t))
    base = t + .348*vapour - .7*wind - 4.25
    return [round(float(base + .7*(.7*(diffuse/2 + direct/4))/(wind+10)), 1) for direct in (0, beam)]


def sunlight(src, out):
    weather = json.loads((src/'weather.json').read_text())
    if weather['utc_offset_seconds'] != 0 or weather['hourly']['time'][0] != '2024-07-30T00:00' or weather['hourly_units']['wind_speed_10m'] != 'm/s':
        raise ValueError('Expected 30 July 2024, UTC and wind in m/s')
    info = grid(4)
    surface = skyline(info)
    counts = np.zeros(surface.shape, np.uint8)
    hours = np.zeros_like(counts)
    times = list(range(8, 21, 2))
    for i in range(13, 44):
        hour = i/2
        sun = lit(surface, hour)
        counts += sun
        if hour in times:
            hours[sun] |= 1 << times.index(hour)
    print('Maximum direct sun', counts.max()/2, 'hours')
    save(out, 'sun', **info, values=counts, hours=hours, heat=[temperatures(weather['hourly'], h) for h in times])
