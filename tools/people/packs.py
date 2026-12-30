from hashlib import sha256
from json import loads
from pathlib import Path
from re import search
from urllib.request import urlopen
from zipfile import ZipFile


packs = {
    'shirts01_cc0': ('a5a723b0e84a109bb190fcfeac7f1de4138d875da3e30fe5b3340eac9f38bcd3', {
        'polo': 'namuhekam_male_polo_shirt', 'tee': 'elvs_crude_t-shirt_male',
        'cami': 'toigo_camisole_top', 'keyhole': 'toigo_keyhole_tank_top',
        'halter': 'toigo_turtleneck_halter_top', 'cable': 'toigo_fisherman_sweater',
    }),
    'shirts02_ccby': ('d711ca9f73212de855257ac08422e1e0ccb802e5231315c2a360d0fcfea5033e', {
        'rib': 'mindfront_knitted_sweater_02',
    }),
    'shirts03_ccby': ('b3ff3596723dbc87cb07389895da760b667cf413f2c67869ccb0cdfb82a79a8a', {
        'tank': 'mindfront_tank_top_01', 'crop': 'punkduck_high_neck_crop_top',
    }),
    'suits01_cc0': ('2b1d8676f3863b188e9eea98c1d8f234543d54c440e791d92b819f8ee1861f19', {
        'tie': 'toigo_male_suit_tie_and_jacket', 'double': 'toigo_male_double-breasted_suit',
        'tailored': 'toigo_female_double-breasted_suit', 'twoPiece': 'toigo_female_suit_2',
    }),
    'dress01_cc0': ('f49ba54a3c93acd3c3307cc5a96cfc65daf8abfed9212a7e580791d821c9e93a', {
        'shift': 'toigo_shift_dress', 'sundress': 'toigo_camisole_dress_with_full_skirt',
        'midi': 'toigo_halter_dress_midi', 'gathered': 'toigo_halter_dress_knee_length',
    }),
    'pants01_cc0': ('e4e0ec60db34f279be291a83cfd7b342a7c5cf09bb7676682a5f39f4f6ac4ad9', {
        'wool': 'toigo_wool_pants', 'balloon': 'toigo_harem_pants',
    }),
    'pants02_ccby': ('9dbcd65e03ab100977079b6960e91c334bed92e948aeda5423f11997a133904a', {
        'denim': 'punkduck_male_classic_jeans', 'chinos': 'mindfront_male_trousers_2',
        'washed': 'mindfront_male_trousers_1', 'embroidered': 'mindfront_female_trousers_1',
    }),
    'pants03_ccby': ('8753f0cd79a9987a6f490ec5621a4a392df90647ca504fa2c1a500f9c3c2f26a', {
        'cutoffs': 'punkduck_female_short_jeans', 'board': 'mindfront_male_swimming_trunks_01',
        'trunks': 'mindfront_male_swimming_trunks_02', 'racing': 'mindfront_male_swimming_trunks_03',
    }),
    'underwear03_cc-by': ('2dfe0594808d0d296649c613d764bb1192c3a59f6c78f6f58ace32aa966c59f6', {
        'pool': 'mindfront_f_one-piece_swimsuit_01', 'scoop': 'punkduck_one_piece_bikini01',
    }),
}

root = Path('work/wardrobe')
credits = [
    'Españavuelo · Street and beach clothing', '',
    'MakeHuman Community: https://static.makehumancommunity.org/assets/assetpacks/index.html',
    'Changes: fitted to new bodies, reweighted, remeshed, retextured and simplified for distance.',
    'CC0: https://creativecommons.org/publicdomain/zero/1.0/',
    'CC BY 4.0: https://creativecommons.org/licenses/by/4.0/',
]
for pack, (digest, garments) in packs.items():
    name = pack.split('_')[0]
    archive = root / 'packs' / (pack + '.zip')
    archive.parent.mkdir(parents=True, exist_ok=True)
    if not archive.exists():
        with urlopen(f'https://files.makehumancommunity.org/asset_packs/{name}/{archive.name}', timeout=90) as response:
            archive.write_bytes(response.read())
    if sha256(archive.read_bytes()).hexdigest() != digest:
        raise ValueError(f'Unexpected pack: {archive}. Verify the source and licences before rebuilding.')
    credits.extend(['', f'https://static.makehumancommunity.org/assets/assetpacks/{name}.html'])
    with ZipFile(archive) as z:
        entries = loads(z.read('packs/' + name + '.json'))
        for key, garment in garments.items():
            info = entries[garment]
            source = f'clothes/{garment}/'
            folder = root / key
            folder.mkdir(exist_ok=True)
            for ext in ['mhclo', 'mhmat', 'obj']:
                entry, = [f for f in z.namelist() if f.startswith(source) and f.endswith('.' + ext)]
                data = z.read(entry)
                if b'agpl' in data[:1024].lower():
                    raise ValueError(f'Conflicting licence: {garment}')
                (folder / ('source.' + ext)).write_bytes(data)
            header = (folder / 'source.mhclo').read_text()[:512]
            if info['license'] == 'CC0' and 'CC0' in header:
                licence = 'CC0'
            elif info['license'] == 'CC-BY' and search(r'(?i)license:? CC[ -]BY 4\.0', header):
                licence = 'CC BY 4.0'
            else:
                raise ValueError(f'Unchecked licence: {garment}')
            material = (folder / 'source.mhmat').read_text()
            diffuse = search(r'(?im)^diffuseTexture\s+(\S+)', material)[1]
            (folder / 'diffuse.png').write_bytes(z.read(source + diffuse))
            credits.append(f"{garment} — {info['author']} — {licence} — {info['source']}")
Path('public/wardrobe-credits.txt').write_text('\n'.join(credits) + '\n')
