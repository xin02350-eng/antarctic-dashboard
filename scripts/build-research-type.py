"""Build one local variable font from the project's OFL Noto Sans SC shards.

Run with Python + fontTools[woff] after adding new interface copy.
The shards share an axis map and use simple TrueType outlines. Preserve
their variation deltas, including the advance widths of Latin figures.
"""
from pathlib import Path
import re

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont


root = Path(__file__).resolve().parents[1]
sources = root / 'assets/vendor/legacy-home-fonts-20261207'
target = root / 'assets/fonts/polar-sans-v1.woff2'
inputs = [root / name for name in ('expedition.html', 'field-frame.html',
          'globe-frame.html', 'observatory.html', 'js/instrument-history.js',
          'js/telemetry-access.js', 'js/observatory.js', 'js/field-frame.js',
          'js/earth-network.js', 'js/scene-recovery.js')]
for pattern in ['expedition-*.js', 'polar-*.js']:
    inputs.extend((root / 'js').glob(pattern))
text = ''.join(p.read_text(encoding='utf8') for p in inputs)
pending = set(range(32, 127)) | {ord(c) for c in text if ord(c) >= 160}
glyphs = {'.notdef': TTGlyphPen(None).glyph()}
metrics, cmap, variations = {'.notdef': (1000, 0)}, {}, {'.notdef': []}
axis_map = None
for block in (sources / 'modern.css').read_text(encoding='utf8').split('@font-face'):
    if 'Noto Sans SC' not in block or 'weight: 300;' not in block:
        continue
    with TTFont(sources / re.search(r'url\(\./(.*?)\)', block)[1], lazy=True) as font:
        lookup = font.getBestCmap()
        selected = pending.intersection(lookup)
        if not selected:
            continue
        axis = font['fvar'].axes[0]
        assert (axis.axisTag, axis.minValue, axis.defaultValue, axis.maxValue) == ('wght', 100, 100, 900)
        assert font['head'].unitsPerEm == 1000
        if axis_map is not None:
            assert axis_map.segments == font['avar'].segments
        axis_map = font['avar']
        for code in sorted(selected):
            name, original = 'uni%04X' % code, lookup[code]
            glyph = font['glyf'][original]
            if glyph.isComposite():
                raise ValueError('Composite glyph: ' + chr(code))
            glyphs[name] = glyph
            metrics[name] = font['hmtx'][original]
            variations[name] = font['gvar'].variations[original]
            cmap[code] = name
        pending.difference_update(selected)
# Symbols outside this family use the same system fallback as other icons.
missing = {c for c in pending if 0x3400 <= c <= 0x9fff or c < 127}
if missing:
    raise ValueError('Missing glyphs: ' + ''.join(map(chr, sorted(missing))))

fb = FontBuilder(1000, isTTF=True)
fb.setupGlyphOrder(list(glyphs))
fb.setupCharacterMap(cmap)
fb.setupGlyf(glyphs)
fb.setupHorizontalMetrics(metrics)
fb.setupHorizontalHeader(ascent=1160, descent=-288)
fb.setupOS2(sTypoAscender=880, sTypoDescender=-120, usWinAscent=1160,
            usWinDescent=288, usWeightClass=100)
fb.setupNameTable({'familyName':'Polar Sans', 'styleName':'Thin',
                   'fullName':'Polar Sans Thin', 'psName':'PolarSans-Thin',
                   'copyright':'Derived from Noto Sans SC (c) Adobe. SIL Open Font License 1.1.',
                   'licenseDescription':(sources / 'notosanssc-OFL.txt').read_text(encoding='utf8')})
fb.setupFvar([('wght', 100, 100, 900, 'Weight')], [])
fb.font['avar'] = axis_map
fb.setupGvar(variations)
fb.setupPost()
fb.setupMaxp()
fb.font.flavor = 'woff2'
fb.font.recalcTimestamp = False
fb.font['head'].created = fb.font['head'].modified = 3800000000
fb.save(target)
print(target.name, len(cmap), 'glyphs,', target.stat().st_size, 'bytes')
