"""Generate Codel brand images, 25 daily social cards and the launch videos.

    python3 -m venv .venv && .venv/bin/pip install Pillow
    node scripts/dump-targets.mjs > marketing/targets.json
    .venv/bin/python scripts/make_assets.py [images|cards|videos|all]

Needs ffmpeg on PATH for videos. Uses Menlo (macOS); set CODEL_FONT to another mono .ttf/.ttc elsewhere.
"""
import json, math, os, random, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT = os.environ.get('CODEL_FONT', '/System/Library/Fonts/Menlo.ttc')
TARGETS = json.load(open(os.path.join(ROOT, 'marketing', 'targets.json')))

BG = (3, 6, 10); PANEL = (6, 12, 10); LINE = (44, 63, 51)
CYAN = (251, 251, 247); DIM = (47, 191, 106); FAINT = (44, 63, 51); TEXT = (251, 251, 247); MUTED = (154, 166, 156)
RED = (255, 48, 73); GREEN = (52, 217, 119); GOLD = (255, 207, 74)

LETTERS = [
    [' ██████╗', '██╔════╝', '██║     ', '██║     ', '╚██████╗', ' ╚═════╝'],
    [' ██████╗ ', '██╔═══██╗', '██║   ██║', '██║   ██║', '╚██████╔╝', ' ╚═════╝ '],
    ['██████╗ ', '██╔══██╗', '██║  ██║', '██║  ██║', '██████╔╝', '╚═════╝ '],
    ['███████╗', '██╔════╝', '█████╗  ', '██╔══╝  ', '███████╗', '╚══════╝'],
    ['██╗     ', '██║     ', '██║     ', '██║     ', '███████╗', '╚══════╝'],
]
LOGO = [''.join(L[r] for L in LETTERS) for r in range(6)]
_bounds = []
_x = 0
for L in LETTERS:
    _bounds.append((_x, _x + len(L[0]))); _x += len(L[0])
def logo_color(i, j, c):
    for k, (a, b) in enumerate(_bounds):
        if a <= j < b: return [RED, TEXT, GREEN, RED, TEXT][k]
    return TEXT

_fonts = {}
def font(size, bold=False):
    k = (size, bold)
    if k not in _fonts:
        _fonts[k] = ImageFont.truetype(FONT, size, index=1 if bold else 0)
    return _fonts[k]


class Canvas:
    """A character-cell canvas with a glow layer."""
    def __init__(self, w, h, fs):
        self.w, self.h, self.fs = w, h, fs
        self.cw = font(fs).getlength('M')
        self.ch = round(fs * 1.22)
        self.img = Image.new('RGB', (w, h), BG)
        self.glow = Image.new('RGB', (w, h), (0, 0, 0))
        self.d = ImageDraw.Draw(self.img)
        self.g = ImageDraw.Draw(self.glow)

    def text(self, x, y, s, color=CYAN, size=None, bold=False, glow=True, anchor='la'):
        f = font(size or self.fs, bold)
        self.d.text((x, y), s, fill=color, font=f, anchor=anchor)
        if glow:
            self.g.text((x, y), s, fill=color, font=f, anchor=anchor)

    def center(self, y, s, color=CYAN, size=None, bold=False, glow=True):
        self.text(self.w / 2, y, s, color, size, bold, glow, anchor='ma')

    def block(self, rows, cx, y, color=CYAN, size=None, glow=True, colors=None):
        """Draw a list of strings as a monospace block centred on cx."""
        size = size or self.fs
        cw = font(size).getlength('M'); lh = round(size * 1.18)
        x0 = cx - cw * max(len(r) for r in rows) / 2
        f = font(size)
        for i, r in enumerate(rows):
            if colors:
                for j, c in enumerate(r):
                    if c != ' ':
                        col = colors(i, j, c)
                        self.d.text((x0 + j * cw, y + i * lh), c, fill=col, font=f)
                        if glow: self.g.text((x0 + j * cw, y + i * lh), c, fill=col, font=f)
            else:
                self.d.text((x0, y + i * lh), r, fill=color, font=f)
                if glow: self.g.text((x0, y + i * lh), r, fill=color, font=f)
        return lh * len(rows)

    def rect(self, box, outline=LINE, fill=None, width=2, radius=10):
        self.d.rounded_rectangle(box, radius=radius, outline=outline, fill=fill, width=width)

    def tiles(self, cx, y, colors, size):
        gap = size // 5
        total = len(colors) * size + (len(colors) - 1) * gap
        x = cx - total / 2
        for c in colors:
            self.d.rounded_rectangle((x, y, x + size, y + size), radius=size // 6, fill=c)
            x += size + gap

    def finish(self, glow_radius=10, strength=0.9):
        blur = self.glow.filter(ImageFilter.GaussianBlur(glow_radius))
        out = Image.blend(self.img, blur, 0).copy()
        from PIL import ImageChops
        out = ImageChops.add(self.img, Image.eval(blur, lambda v: int(v * strength)))
        return out


RAMP = ' .,:;-=+*#%@'
PAL = [[(70, 6, 14), (130, 12, 28), (190, 26, 46)], [(6, 50, 24), (12, 100, 48), (26, 150, 74)], [(40, 44, 44), (90, 96, 94), (150, 156, 152)]]

def plasma(cv, t, dimc=0.55):
    """ASCII plasma like the site background, dimmed toward the centre."""
    fs = max(12, int(cv.fs * 0.6)); f = font(fs)
    cw = f.getlength('M'); lh = fs * 1.25
    cols, rows = int(cv.w / cw) + 1, int(cv.h / lh) + 1
    cx, cy = cols / 2, rows / 2
    buckets = {}
    for y in range(rows):
        bufs = {}
        for x in range(cols):
            v = (math.sin(x * 0.055 + t * 0.6) + math.sin(y * 0.11 - t * 0.45) + math.sin(x * 0.035 + y * 0.07 + t * 0.33)
                 + math.sin(math.hypot((x - cx) * 0.5, y - cy) * 0.16 - t * 0.9))
            v = (v + 4) / 8; v = max(0, min(0.999, v * v * 1.25))
            d = math.hypot((x - cx) / cx, (y - cy) / cy)
            v *= min(1, 0.25 + d * dimc)
            ch = RAMP[int(v * len(RAMP))]
            if ch == ' ': continue
            hue = int(((math.sin(x * 0.02 - y * 0.05 + t * 0.2) + 1) / 2) * 2.999)
            k = (hue, min(2, int(v * 3)))
            bufs.setdefault(k, [' '] * cols)[x] = ch
        for k, b in bufs.items():
            cv.d.text((0, y * lh), ''.join(b), fill=PAL[k[0]][k[1]], font=f)

def snow(cv, t, seed=1, n=70):
    rnd = random.Random(seed)
    f = font(int(cv.fs * 0.8))
    for i in range(n):
        x0 = rnd.random() * cv.w; v = 40 + rnd.random() * 90; ph = rnd.random() * 6
        y = (rnd.random() * cv.h + t * v) % (cv.h + 40) - 20
        x = x0 + math.sin(t * 0.8 + ph) * 12
        cv.d.text((x, y), '*.+'[i % 3], fill=GOLD if i % 9 == 0 else (230, 236, 232), font=f)


def xmas_char(i, j, c):
    if c in 'o@O0': return RED
    if c in '%^/\\~-': return GREEN
    if c in '*+.v': return GOLD
    return TEXT

def tile_color(p):
    if p >= 100: return GREEN
    if p >= 85: return (46, 160, 96)
    if p >= 60: return GOLD
    if p >= 30: return RED
    return (40, 40, 40)

# ---------------------------------------------------------------- images

def make_images():
    out = os.path.join(ROOT, 'public', 'img')
    # OG / link preview 1200x630
    cv = Canvas(1200, 630, 26)
    plasma(cv, 2.0)
    snow(cv, 3.3, seed=7, n=60)
    cv.block(LOGO, 600, 60, size=30, colors=logo_color)
    cv.center(270, "ADVENT EDITION * 2026", RED, size=30, bold=True)
    cv.center(330, "code the picture. 6 runs. how close can you get?", TEXT, size=24, glow=False)
    tree = TARGETS[2]['rows']
    cv.block(tree, 600, 385, size=17, colors=lambda i, j, c: GOLD if i == 0 else (RED if c == '#' else GREEN))
    cv.finish().save(os.path.join(out, 'og.png'), optimize=True)
    # App icons
    for s in (192, 512):
        cv = Canvas(s, s, int(s * 0.3))
        cv.rect((0, 0, s - 1, s - 1), outline=BG, fill=BG, radius=int(s * 0.2))
        cv.center(int(s * 0.3), "[c]", CYAN, size=int(s * 0.34), bold=True)
        cv.finish(glow_radius=max(3, s // 40)).save(os.path.join(out, f'icon-{s}.png'), optimize=True)
    print('images ok')

# ---------------------------------------------------------------- daily cards

def make_cards():
    out = os.path.join(ROOT, 'marketing', 'cards'); os.makedirs(out, exist_ok=True)
    for p in TARGETS:
        W, H = 1080, 1350
        cv = Canvas(W, H, 30)
        plasma(cv, p['n'] * 1.3, 0.35)
        snow(cv, p['n'] * 1.7, seed=p['n'], n=60)
        cv.center(70, "[CODEL]  ADVENT 2026", DIM, size=34, bold=True)
        cv.center(150, f"DOOR {p['n']}", GOLD, size=88, bold=True)
        cv.center(270, p['title'], TEXT, size=42, glow=False)
        size = int(min(900 / (p['w'] * 0.602), 620 / (p['h'] * 1.18), 46))
        bw = p['w'] * size * 0.602; bh = p['h'] * size * 1.18
        top = 360 + (640 - bh) / 2
        cv.rect((W / 2 - bw / 2 - 40, top - 40, W / 2 + bw / 2 + 40, top + bh + 40), outline=DIM, fill=PANEL, radius=18)
        cv.block(p['rows'], W / 2, top, size=size, colors=xmas_char)
        cv.center(1090, "can you code this?", CYAN, size=54, bold=True)
        cv.center(1170, "6 runs  ·  play free  ·  link in bio", MUTED, size=30, glow=False)
        cv.finish().save(os.path.join(out, f"door-{p['n']:02d}.png"), optimize=True)
    print('cards ok')

# ---------------------------------------------------------------- videos

FPS = 30

def ease(x): x = max(0, min(1, x)); return x * x * (3 - 2 * x)

def typed(s, t, cps=28):
    return s[: max(0, int(t * cps))]

TREE = TARGETS[2]['rows']
CODE1 = ["function draw(x, y) {", "  if (y < 9 && abs(x - 10) <= y)", "    return '*'", "  return ' '", "}"]
CODE2 = ["function draw(x, y) {", "  if (y < 9 && abs(x - 10) <= y)", "    return '*'", "  if (y > 8 && abs(x - 10) < 2)", "    return '#'", "  return ' '", "}"]
OUT1 = [r.replace('#', ' ') for r in TREE]

def teaser_frame(t, W, H):
    """16s launch teaser. Layout is a centred column that scales with the frame."""
    unit = min(W / 30, H / 34)          # base size: 1 "unit"
    fs = int(unit * 0.95)
    cv = Canvas(W, H, fs)
    plasma(cv, t)
    snow(cv, t, n=int(W * H / 30000))
    cx = W / 2
    big = int(unit * 1.6)

    if t < 2.2:  # terminal boot
        s = typed("$ codel --advent 2026", t - 0.2, 18)
        cur = '_' if int(t * 3) % 2 == 0 else ' '
        cv.center(H * 0.45, s + cur, CYAN, size=int(unit * 1.1))
        if t > 1.6: cv.center(H * 0.45 + unit * 2, "opening 25 doors...", MUTED, size=int(unit * 0.8), glow=False)
    elif t < 4.6:  # logo
        k = ease((t - 2.2) / 0.6)
        col = tuple(int(c * k) for c in CYAN)
        cv.block(LOGO, cx, H * 0.30, size=int(unit * 0.95), colors=lambda i, j, c: tuple(int(v * k) for v in logo_color(i, j, c)))
        if t > 2.9: cv.center(H * 0.30 + unit * 7.5, "ADVENT EDITION", RED, size=big, bold=True)
        if t > 3.4: cv.center(H * 0.30 + unit * 10, "* 2026 *", GOLD, size=int(unit * 1.1))
    elif t < 6.8:  # pitch
        lines = [("a new ascii picture", TEXT), ("every day.", TEXT), ("", TEXT), ("write code", CYAN), ("to draw it.", CYAN)]
        for i, (s, c) in enumerate(lines):
            st = 4.6 + i * 0.35
            if t > st: cv.center(H * 0.33 + i * unit * 2.2, typed(s, t - st, 40), c, size=big, bold=c == CYAN)
    elif t < 9.6:  # calendar
        cv.center(H * 0.14, "25 doors. 25 pictures.", GOLD, size=int(unit * 1.2), bold=True)
        cell = unit * 4.6; gap = unit * 0.6
        x0 = cx - (5 * cell + 4 * gap) / 2; y0 = H * 0.24
        for i in range(25):
            r, c = divmod(i, 5)
            x = x0 + c * (cell + gap); y = y0 + r * (cell + gap)
            opened = t > 7.0 + i * 0.09
            cv.rect((x, y, x + cell, y + cell), outline=GREEN if opened else LINE, fill=PANEL, width=3, radius=int(unit * 0.4))
            cv.text(x + unit * 0.3, y + unit * 0.2, str(i + 1), DIM, size=int(unit * 0.7), glow=False)
            ico = TARGETS[i]['icon'] if opened else '#'
            cv.text(x + cell / 2, y + cell / 2 - unit * 0.6, ico, [RED, CYAN, GREEN][i % 3] if opened else LINE, size=int(unit * 1.2), anchor='ma', glow=opened)
    elif t < 13.6:  # gameplay
        lt = t - 9.6
        cv.center(H * 0.07, "DOOR 3 · O Tannenbaum", GOLD, size=int(unit * 1.0), bold=True)
        gs = int(unit * 0.95)
        cv.text(cx, H * 0.13, "TARGET", MUTED, size=int(unit * 0.6), anchor='ma', glow=False)
        cv.block(TREE, cx, H * 0.16, size=gs)
        code = CODE1 if lt < 2.2 else CODE2
        y = H * 0.48
        cv.rect((W * 0.08, y - unit * 0.6, W * 0.92, y + unit * 9.2), outline=LINE, fill=PANEL, radius=int(unit * 0.4))
        shown = 0
        for i, line in enumerate(code):
            ct = lt if lt < 2.2 else lt - 2.2
            prog = ct * 70 - sum(len(l) for l in code[:i])
            if lt >= 2.2 and code[i] in CODE1: prog = 999
            if prog <= 0: break
            cv.text(W * 0.11, y + i * unit * 1.25, line[: int(prog)], TEXT, size=int(unit * 0.85), glow=False)
        # output + score
        oy = H * 0.74
        if lt > 1.2:
            rows = OUT1 if lt < 3.3 else TREE
            n = min(len(rows), int(((lt - 1.2) if lt < 3.3 else (lt - 3.3)) * 22))
            cv.text(cx, oy - unit * 0.9, "YOURS", MUTED, size=int(unit * 0.6), anchor='ma', glow=False)
            cv.block([r for r in rows[:n]] or [' '], cx, oy, size=int(unit * 0.6), colors=lambda i, j, c: GREEN)
            pct = 93 if lt < 3.3 else 100
            k = ease(((lt - 1.2) if lt < 3.3 else (lt - 3.3)) / 0.6)
            shown = int((0 if lt < 3.3 else 93) + (pct - (0 if lt < 3.3 else 93)) * k)
            cv.text(W * 0.9, oy + unit * 2, f"{shown}%", GREEN if shown == 100 else CYAN, size=int(unit * 1.8), bold=True, anchor='ra')
            cv.tiles(W * 0.80, oy + unit * 5, [tile_color(93)] + ([tile_color(100)] if lt > 3.5 else [LINE]) + [LINE] * 4, int(unit * 0.7))
    else:  # share + CTA
        lt = t - 13.6
        cv.center(H * 0.20, "Door unwrapped!", GREEN, size=big, bold=True)
        cv.tiles(cx, H * 0.30, [tile_color(93), tile_color(100)], int(unit * 2.2))
        cv.center(H * 0.30 + unit * 3.4, "100% in 2/6 runs · 86 chars", TEXT, size=int(unit * 0.9), glow=False)
        if lt > 0.5: cv.center(H * 0.50, "can you beat it?", CYAN, size=int(unit * 1.5), bold=True)
        if lt > 1.0:
            cv.block(LOGO, cx, H * 0.62, size=int(unit * 0.7), colors=logo_color)
            cv.center(H * 0.62 + unit * 5, "doors 1-3 open now. a new one every day", GOLD, size=int(unit * 1.0), bold=True)
            cv.center(H * 0.62 + unit * 7, "free · no sign-up · link in bio", MUTED, size=int(unit * 0.8), glow=False)
    return cv.finish(glow_radius=max(6, int(unit * 0.5)))


def challenge_frame(t, W, H, door=3):
    """12s 'can you code this?' reel: target, 3 runs with rising scores."""
    p = TARGETS[door - 1]
    unit = min(W / 30, H / 34)
    cv = Canvas(W, H, int(unit))
    plasma(cv, t, 0.4)
    snow(cv, t, seed=door, n=int(W * H / 30000))
    cx = W / 2
    cv.center(H * 0.06, f"DOOR {door} · {p['title']}", GOLD, size=int(unit * 1.1), bold=True)
    cv.center(H * 0.11, "can you code this?", CYAN, size=int(unit * 1.4), bold=True)
    gs = int(min(W * 0.8 / (p['w'] * 0.602), unit * 1.1))
    cv.block(p['rows'], cx, H * 0.18, size=gs)
    runs = [34, 71, 100]
    stage = min(2, int(max(0, t - 2) / 3)) if t >= 2 else -1
    rnd = random.Random(door)
    if stage >= 0:
        pct = runs[stage]
        # Show an output that is "pct" correct: drop a slice of ink cells
        ink = [(i, j) for i, r in enumerate(p['rows']) for j, c in enumerate(r) if c != ' ']
        keep = set(rnd.sample(ink, int(len(ink) * pct / 100))) if pct < 100 else set(ink)
        rows = [''.join(c if (i, j) in keep else ' ' for j, c in enumerate(r)) for i, r in enumerate(p['rows'])]
        cv.text(cx, H * 0.53, f"RUN {stage + 1}/6", MUTED, size=int(unit * 0.8), anchor='ma', glow=False)
        cv.block(rows, cx, H * 0.57, size=int(gs * 0.75), colors=lambda i, j, c: GREEN if pct == 100 else GOLD)
        cv.center(H * 0.82, f"{pct}%", GREEN if pct == 100 else CYAN, size=int(unit * 3), bold=True)
        cv.tiles(cx, H * 0.92, [tile_color(runs[k]) if k <= stage else LINE for k in range(3)] + [LINE] * 3, int(unit * 1.2))
    else:
        cv.center(H * 0.70, typed("function draw(x, y) {", t, 14), TEXT, size=int(unit), glow=False)
    if t > 10.6:
        cv.d.rectangle((0, H * 0.48, W, H), fill=BG)
        cv.center(H * 0.60, "your turn.", CYAN, size=int(unit * 2), bold=True)
        cv.center(H * 0.70, "codel · advent 2026", GOLD, size=int(unit * 1.1), bold=True)
        cv.center(H * 0.76, "free · link in bio", MUTED, size=int(unit * 0.9), glow=False)
    return cv.finish(glow_radius=max(6, int(unit * 0.5)))


def render(name, fn, W, H, secs):
    out = os.path.join(ROOT, 'marketing', 'video'); os.makedirs(out, exist_ok=True)
    path = os.path.join(out, name)
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                           '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'medium', '-movflags', '+faststart', path], stdin=subprocess.PIPE)
    for i in range(int(secs * FPS)):
        ff.stdin.write(fn(i / FPS, W, H).tobytes())
    ff.stdin.close(); ff.wait()
    print('wrote', path)


def make_videos(only=None):
    jobs = [
        ('codel-teaser-9x16.mp4', teaser_frame, 1080, 1920, 16.5),
        ('codel-challenge-door3-9x16.mp4', challenge_frame, 1080, 1920, 13),
    ]
    for j in jobs:
        if not only or only in j[0]: render(*j)
    # Square and landscape cuts: the vertical video over a blurred, darkened copy of itself.
    vd = os.path.join(ROOT, 'marketing', 'video')
    src = os.path.join(vd, 'codel-teaser-9x16.mp4')
    for name, (W, H) in {'codel-teaser-1x1.mp4': (1080, 1080), 'codel-teaser-16x9.mp4': (1920, 1080)}.items():
        fc = (f"[0:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},boxblur=20:2,eq=brightness=-0.25[bg];"
              f"[0:v]scale=-2:{H}[fg];[bg][fg]overlay=(W-w)/2:0")
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-filter_complex', fc, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', os.path.join(vd, name)], check=True)
        print('wrote', name)


if __name__ == '__main__':
    what = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if what in ('images', 'all'): make_images()
    if what in ('cards', 'all'): make_cards()
    if what in ('videos', 'all'): make_videos(sys.argv[2] if len(sys.argv) > 2 else None)
    if what == 'still':  # quick preview frames
        os.makedirs(os.environ.get('STILLS', 'stills'), exist_ok=True)
        for t in (1, 3.5, 5.8, 8.5, 10.5, 13, 15.5):
            teaser_frame(t, 1080, 1920).save(os.path.join(os.environ.get('STILLS', 'stills'), f't{t}.png'))
