"""Create simplified display plates from the specified EasyEDA fabrication exports.

Run with the two source ZIPs, August first. Coordinates are reduced to an
illustration grid. No nets, hole diameters, fabrication dimensions, component
identifiers, internal copper, or source documents are included in the site.
"""
import re
import sys
from pathlib import Path
from zipfile import ZipFile


def plate(source, date, layers):
    with ZipFile(source) as archive:
        def read(name):
            data = archive.read("Gerber_" + name).decode("utf-8")
            if date not in data or "%FSLAX45Y45*%" not in data or "%MOMM*%" not in data:
                raise ValueError("Unexpected Gerber export")
            return data
        outline = read("BoardOutlineLayer.GKO").split("G54D10*")[1].split("G54D11*")[0]
        top = read("TopLayer.GTL").split("Track Start*")[1].split("Track End*")[0]
        bottom = read("BottomLayer.GBL").split("Track Start*")[1].split("Track End*")[0]
        mask = read("TopSolderMaskLayer.GTS").split("Pad Start*")[1].split("Pad End*")[0]
        assert 2 + sum(n.startswith("Gerber_InnerLayer") for n in archive.namelist()) == layers

    def points(text):
        return [(int(x), -int(y), op) for x, y, op in
                re.findall(r"X(-?\d+)Y(-?\d+)(?:I-?\d+J-?\d+)?D0([123])\*", text)]
    edges = points(outline)
    xs, ys, _ = zip(*edges)
    scale = 204 / max(max(xs)-min(xs), max(ys)-min(ys))
    def xy(x,y):
        return round(120+(x-(min(xs)+max(xs))/2)*scale), round(116+(y-(min(ys)+max(ys))/2)*scale)
    def path(records):
        parts=[]
        for x,y,op in records:
            u,v=xy(x,y)
            parts.append(('M' if op=='2' else 'L')+str(u)+' '+str(v))
        return ''.join(parts)
    pads=''.join(f'M{u} {v}h.1' for u,v in sorted({xy(x,y) for x,y,op in points(mask) if op=='3'}))
    markup=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 234" fill="none" stroke-linecap="round" stroke-linejoin="round">
<title>{date} · PCB</title>
<path d="{path(edges)}Z" fill="#133147" stroke="#98bed0" stroke-width="1.2"/>
<path d="{path(points(bottom))}" stroke="#4d809a" stroke-width=".85"/>
<path d="{path(points(top))}" stroke="#a5c9d7" stroke-width=".75"/>
<path d="{pads}" stroke="#e1b881" stroke-width="2"/>
</svg>
'''
    dest=Path(__file__).resolve().parents[1]/'assets/hardware'/('board-'+date+'.svg')
    dest.write_text(markup,encoding='utf-8')
    print(dest.name, layers, len(markup))


if __name__ == '__main__':
    plate(sys.argv[1], '2026-08-03', 2)
    plate(sys.argv[2], '2026-11-16', 4)
