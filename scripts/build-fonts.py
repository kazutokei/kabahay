"""Makes the two small fonts in public/fonts. Needs: pip install fonttools brotli

    python scripts/build-fonts.py archivo-latin-standard-normal.woff2 atkinson-hyperlegible-next-latin-wght-normal.woff2

The sources come from the npm packages @fontsource-variable/archivo and
@fontsource-variable/atkinson-hyperlegible-next.
"""
import sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

KEEP = ''.join(map(chr, range(0x20, 0x7F))) + '\u00a0Ññ₱’‘“”–—…·″°×'


def save(font, out):
    options = subset.Options(flavor='woff2', layout_features=['kern', 'liga', 'mark', 'mkmk', 'tnum'], hinting=False)
    cutter = subset.Subsetter(options)
    cutter.populate(text=KEEP)
    cutter.subset(font)
    subset.save_font(font, f'public/fonts/{out}', options)


archivo, atkinson = sys.argv[1:]
save(instancer.instantiateVariableFont(TTFont(archivo), {'wdth': 110, 'wght': 700}), 'archivo-700.woff2')
save(instancer.instantiateVariableFont(TTFont(atkinson), {'wght': (400, 700)}), 'atkinson-next.woff2')
