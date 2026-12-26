"""Build the small display face from the local OFL Noto Serif SC sources.

Run with Python + fontTools[woff]. The built WOFF2 ships with the static site.
"""
from pathlib import Path
import re

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont


root = Path(__file__).resolve().parents[1]
sources = root / 'assets/vendor/legacy-home-fonts-20261207'
target = root / 'assets/fonts/field-titles-v1.woff2'
text = ('极地环境观测站分布式自主监系统任务现场网络趋势档案分析实物展示节点定位全球视野'
        '数据记录最新采集研究设备概况项目概览时段通道温度图表覆盖率时间线电量估算'
        '始于，走向未知。工程装置原理说明三维结构客户端照片内部细节与方法演进试验功从接到机双层板四研发变化前后')
pending = set(map(ord, text))
glyphs, metrics, cmap = {'.notdef': TTGlyphPen(None).glyph()}, {'.notdef': (1000,0)}, {}
css = (sources / 'modern.css').read_text(encoding='utf8')
for block in css.split('@font-face'):
    if 'Noto Serif SC' not in block or 'weight: 500;' not in block:
        continue
    font = TTFont(sources / re.search(r'url\(\./(.*?)\)', block)[1], lazy=True)
    lookup = font.getBestCmap()
    selected = pending.intersection(lookup)
    if not selected:
        continue
    assert font['head'].unitsPerEm == 1000
    glyphset = font.getGlyphSet(location={'wght': 530})
    for code in sorted(selected):
        name = 'uni%04X' % code
        original = glyphset[lookup[code]]
        outline = DecomposingRecordingPen(glyphset)
        original.draw(outline)
        pen = TTGlyphPen(None)
        outline.replay(pen)
        glyphs[name] = pen.glyph()
        metrics[name] = (round(original.width), round(original.lsb))
        cmap[code] = name
    pending.difference_update(selected)
    if not pending:
        break
if pending:
    raise ValueError('Missing glyphs: '+''.join(map(chr, pending)))
fb = FontBuilder(1000, isTTF=True)
fb.setupGlyphOrder(list(glyphs))
fb.setupCharacterMap(cmap)
fb.setupGlyf(glyphs)
fb.setupHorizontalMetrics(metrics)
fb.setupHorizontalHeader(ascent=880, descent=-120)
fb.setupOS2(sTypoAscender=880, sTypoDescender=-120, usWinAscent=1160, usWinDescent=288, usWeightClass=530)
fb.setupNameTable({'familyName':'Polar Research Titling', 'styleName':'Regular',
                   'fullName':'Polar Research Titling Regular', 'psName':'PolarResearchTitling-Regular',
                   'copyright':'Derived from Noto Serif SC (c) 2017-2024 Adobe. SIL Open Font License 1.1.',
                   'licenseDescription':(sources / 'notoserifsc-OFL.txt').read_text(encoding='utf8')})
fb.setupPost()
fb.setupMaxp()
fb.font.flavor = 'woff2'
fb.font.recalcTimestamp = False
fb.font['head'].created = fb.font['head'].modified = 3800000000
fb.save(target)
print(target.name, len(cmap), 'glyphs,', target.stat().st_size, 'bytes')
