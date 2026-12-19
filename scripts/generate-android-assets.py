#!/usr/bin/env python3
"""Generate Android launcher icons and splash screens from official BT FitTrack branding assets.

- www/app-icon.webp -> Launcher icons (home screen, app drawer, recent apps, notifications) with safe padding.
- www/splash.webp   -> Full-screen splash screen images across all Android drawable densities.
"""
from pathlib import Path
import re
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ICON_SRC = ROOT / "www" / "app-icon.webp"
SPLASH_SRC = ROOT / "www" / "splash.webp"
RES = ROOT / "android" / "app" / "src" / "main" / "res"

LEGACY_SIZES = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}

FOREGROUND_SIZES = {
    "mipmap-mdpi": 108,
    "mipmap-hdpi": 162,
    "mipmap-xhdpi": 216,
    "mipmap-xxhdpi": 324,
    "mipmap-xxxhdpi": 432,
}


def avg_edge_color(img: Image.Image):
    """Sample corner/edge pixels so adaptive background matches the red/orange gradient."""
    w, h = img.size
    pts = [(4, 4), (w - 5, 4), (4, h - 5), (w - 5, h - 5)]
    cols = [img.getpixel(p)[:3] for p in pts]
    return tuple(sum(c[i] for c in cols) // 4 for i in range(3))


def fit_square_padded(img: Image.Image, side: int, pad_ratio: float, bg_rgb):
    """Center full square image with safe padding (e.g. 0.10 = 10% per side) without cropping."""
    canvas = Image.new("RGBA", (side, side), bg_rgb + (255,))
    inner = max(1, round(side * (1.0 - 2.0 * pad_ratio)))
    scale = min(inner / img.width, inner / img.height)
    nw = max(1, round(img.width * scale))
    nh = max(1, round(img.height * scale))
    resized = img.resize((nw, nh), Image.Resampling.LANCZOS)
    canvas.paste(resized, ((side - nw) // 2, (side - nh) // 2), resized)
    return canvas


def cover_resize(img: Image.Image, w: int, h: int):
    """Scale image to fill (w, h) preserving aspect ratio, center-cropped."""
    scale = max(w / img.width, h / img.height)
    nw = max(w, round(img.width * scale))
    nh = max(h, round(img.height * scale))
    resized = img.resize((nw, nh), Image.Resampling.LANCZOS)
    left = (nw - w) // 2
    top = (nh - h) // 2
    return resized.crop((left, top, left + w, top + h))


def main():
    if not ICON_SRC.exists():
        raise FileNotFoundError(f"Missing icon source: {ICON_SRC}")
    if not SPLASH_SRC.exists():
        raise FileNotFoundError(f"Missing splash source: {SPLASH_SRC}")
    if not RES.exists():
        raise FileNotFoundError(f"Missing Android res dir: {RES}")

    icon = Image.open(ICON_SRC).convert("RGBA")
    splash = Image.open(SPLASH_SRC).convert("RGBA")
    bg_rgb = avg_edge_color(icon)
    bg_hex = "#{:02x}{:02x}{:02x}".format(*bg_rgb)
    # Match gradient edge for splash background XML.
    sp_rgb = avg_edge_color(splash)
    sp_hex = "#{:02x}{:02x}{:02x}".format(*sp_rgb)
    print(f"Loaded icon ({icon.width}x{icon.height}) bg={bg_hex}, splash ({splash.width}x{splash.height}) bg={sp_hex}")

    # 1. Adaptive icon background XML matches the red/orange icon gradient edge.
    bg_xml = RES / "values" / "ic_launcher_background.xml"
    bg_xml.parent.mkdir(parents=True, exist_ok=True)
    bg_xml.write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        "<resources>\n"
        f'    <color name="ic_launcher_background">{bg_hex}</color>\n'
        "</resources>\n",
        encoding="utf-8",
    )

    # 2. Legacy square & round launcher icons with 10% safe padding from all edges.
    for folder, size in LEGACY_SIZES.items():
        out_dir = RES / folder
        out_dir.mkdir(parents=True, exist_ok=True)

        sq = fit_square_padded(icon, size, 0.10, bg_rgb)
        sq.save(out_dir / "ic_launcher.png", "PNG")

        rnd_canvas = fit_square_padded(icon, size, 0.10, bg_rgb)
        mask = Image.new("L", (size, size), 0)
        ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
        out_rnd = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        out_rnd.paste(rnd_canvas, (0, 0), mask)
        out_rnd.save(out_dir / "ic_launcher_round.png", "PNG")

    # 3. Adaptive icon foreground (exact 10% safe padding from all edges so circle/squircle never clips logo).
    for folder, size in FOREGROUND_SIZES.items():
        out_dir = RES / folder
        out_dir.mkdir(parents=True, exist_ok=True)
        fg = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        inner = max(1, round(size * 0.80))
        logo_fg = fit_square_padded(icon, inner, 0.0, bg_rgb)
        fg.paste(logo_fg, ((size - inner) // 2, (size - inner) // 2), logo_fg)
        fg.save(out_dir / "ic_launcher_foreground.png", "PNG")

    # 4. Replace every generated Android splash.png with full-screen red/orange splash image.
    splashes = sorted(RES.glob("drawable*/splash.png"))
    for sp in splashes:
        with Image.open(sp) as old:
            w, h = old.size
        cover_resize(splash, w, h).save(sp, "PNG")
    print(f"Updated {len(splashes)} splash screen image(s).")

    # 5. Match Android 12+ system splash background to the red/orange splash gradient.
    for style_xml in RES.glob("values*/styles.xml"):
        txt = style_xml.read_text(encoding="utf-8")
        new_txt = re.sub(
            r'(<item name="android:windowSplashScreenBackground">)[^<]+(</item>)',
            rf"\1{sp_hex}\2",
            txt,
        )
        if new_txt != txt:
            style_xml.write_text(new_txt, encoding="utf-8")


if __name__ == "__main__":
    main()
