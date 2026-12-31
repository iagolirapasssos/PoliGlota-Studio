"""Desenha os ícones e as telas de abertura dos aplicativos a partir do logotipo. Uso: python3 scripts/app_icons.py"""
from pathlib import Path
from PIL import Image, ImageDraw

BLUE, YELLOW, WHITE = (31, 95, 208, 255), (255, 200, 61, 255), (255, 255, 255, 255)
S = 16  # o logotipo tem 128 unidades; desenha em 2048 e reduz


def bubble(d, box, r, corner, fill, grow=0):
    x0, y0, x1, y1 = (v * S for v in (box[0] - grow, box[1] - grow, box[2] + grow, box[3] + grow))
    d.rounded_rectangle((x0, y0, x1, y1), (r + grow) * S, fill=fill)
    w, h = (r + grow) * S, (r + grow) * S
    a = (x0, y1 - h, x0 + w, y1) if corner == 'left' else (x1 - w, y1 - h, x1, y1)
    d.rounded_rectangle(a, (4 + grow) * S, fill=fill)


def mark(background):
    """Os dois balões; background: 'square', 'round', 'circle' ou None (transparente)."""
    im = Image.new('RGBA', (128 * S, 128 * S), BLUE if background == 'square' else (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if background == 'round':
        d.rounded_rectangle((0, 0, 128 * S - 1, 128 * S - 1), 28 * S, fill=BLUE)
    if background == 'circle':
        d.ellipse((0, 0, 128 * S - 1, 128 * S - 1), fill=BLUE)
    bubble(d, (22, 30, 96, 78), 20, 'left', WHITE)
    bubble(d, (48, 58, 110, 104), 18, 'right', BLUE, 3.5)
    bubble(d, (48, 58, 110, 104), 18, 'right', YELLOW, -3.5)
    return im


def save(im, size, path):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    im.resize((round(size),) * 2, Image.LANCZOS).save(path, optimize=True)


def on_canvas(logo, w, h, share, color, path):
    im = Image.new('RGBA', (round(w), round(h)), color)
    k = round(min(w, h) * share)
    small = logo.resize((k, k), Image.LANCZOS)
    im.alpha_composite(small, ((im.width - k) // 2, (im.height - k) // 2))
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    (im if color[3] < 255 else im.convert('RGB')).save(path, optimize=True)


free = mark(None)
res = Path('android/app/src/main/res')
for name, k in {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}.items():
    save(mark('round'), 48 * k, res / f'mipmap-{name}/ic_launcher.png')
    circle = Image.new('RGBA', (128 * S,) * 2, (0, 0, 0, 0))
    ImageDraw.Draw(circle).ellipse((0, 0, 128 * S - 1, 128 * S - 1), fill=BLUE)
    small = free.resize((100 * S,) * 2, Image.LANCZOS)
    circle.alpha_composite(small, (14 * S, 14 * S))
    save(circle, 48 * k, res / f'mipmap-{name}/ic_launcher_round.png')
    on_canvas(free, 108 * k, 108 * k, .66, (0, 0, 0, 0), res / f'mipmap-{name}/ic_launcher_foreground.png')
    on_canvas(free, 320 * k, 480 * k, .4, BLUE, res / f'drawable-port-{name}/splash.png')
    on_canvas(free, 480 * k, 320 * k, .4, BLUE, res / f'drawable-land-{name}/splash.png')
on_canvas(free, 480, 320, .4, BLUE, res / 'drawable/splash.png')
(res / 'values/ic_launcher_background.xml').write_text('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#1F5FD0</color>\n</resources>\n')
assets = Path('ios/App/App/Assets.xcassets')
for f in (assets / 'AppIcon.appiconset').glob('*.png'):
    on_canvas(free, 1024, 1024, 1, BLUE, f)
for f in (assets / 'Splash.imageset').glob('*.png'):
    on_canvas(free, 2732, 2732, .16, BLUE, f)
on_canvas(mark('round'), 1024, 1024, .84, (0, 0, 0, 0), 'desktop/build/icon.png')
