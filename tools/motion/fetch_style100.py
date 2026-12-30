"""Takes single recordings out of 100STYLE.zip on Zenodo (CC BY 4.0) without loading all 1.5 GB: python fetch_style100.py OUT PATTERN..."""
import io, os, re, sys, urllib.request, zipfile

URL = 'https://zenodo.org/api/records/8127870/files/100STYLE.zip/content'


class Remote(io.RawIOBase):
    def __init__(self, url):
        self.url, self.at = url, 0
        with urllib.request.urlopen(urllib.request.Request(url, headers={'Range': 'bytes=0-0', 'User-Agent': 'curl/8.7'})) as r: self.size = int(r.headers['Content-Range'].split('/')[1])

    def seekable(self): return True
    def readable(self): return True
    def tell(self): return self.at
    def seek(self, o, w=0): self.at = o if w == 0 else self.at + o if w == 1 else self.size + o; return self.at

    def readinto(self, b):
        n = min(len(b), self.size - self.at)
        if n <= 0: return 0
        with urllib.request.urlopen(urllib.request.Request(self.url, headers={'Range': f'bytes={self.at}-{self.at + n - 1}', 'User-Agent': 'curl/8.7'})) as r: d = r.read()
        b[:len(d)] = d; self.at += len(d); return len(d)


z = zipfile.ZipFile(io.BufferedReader(Remote(URL), 1 << 20)); out = sys.argv[1]; os.makedirs(out, exist_ok=True)
for n in z.namelist():
    if any(re.search(p, n) for p in sys.argv[2:]) and not n.endswith('/'):
        with z.open(n) as r, open(os.path.join(out, os.path.basename(n)), 'wb') as w: w.write(r.read())
        print(n, os.path.getsize(os.path.join(out, os.path.basename(n))))
