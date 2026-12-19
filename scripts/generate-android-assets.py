#!/usr/bin/env python3
"""Generate Android launcher icons and splash screens from www/app-icon.webp without altering the logo."""
from pathlib import Path
import re
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ICON_SRC = ROOT / "www" / "app-icon.webp"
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


def avg_corner_color(img: Image.Image):
    """Sample corner pixels so launcher background and splash screen match the icon seamlessly."""
    w, h = img.size
    pts = [(4, 4), (w - 5, 4), (4, h - 5), (w - 5, h - 5)]
    cols = [img.getpixel(p)[:3] for p in pts]
    return tuple(sum(c[i] for c in cols) // 4 for i in range(3))


def fit_square(img: Image.Image, side: int, bg_rgb):
    """Fit full image inside a square canvas without cropping or distorting."""
    canvas = Image.new("RGBA", (side, side), bg_rgb + (255,))
    scale = min(side / img.width, side / img.height)
    nw = max(1, round(img.width * scale))
    nh = max(1, round(img.height * scale))
    resized = img.resize((nw, nh), Image.Resampling.LANCZOS)
    canvas.paste(resized, ((side - nw) // 2, (side - nh) // 2), resized)
    return canvas


def main():
    if not ICON_SRC.exists():
        raise FileNotFoundError(f"Missing icon source: {ICON_SRC}")
    if not RES.exists():
        raise FileNotFoundError(f"Missing Android res dir: {RES}")

    src = Image.open(ICON_SRC).convert("RGBA")
    bg_rgb = avg_corner_color(src)
    bg_hex = "#{:02x}{:02x}{:02x}".format(*bg_rgb)
    print(f"Loaded {ICON_SRC} ({src.width}x{src.height}), background={bg_hex}")

    # 1. Update adaptive icon background color XML if present (and write if missing).
    bg_xml = RES / "values" / "ic_launcher_background.xml"
    bg_xml.parent.mkdir(parents=True, exist_ok=True)
    bg_xml.write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        "<resources>\n"
        f'    <color name="ic_launcher_background">{bg_hex}</color>\n'
        "</resources>\n",
        encoding="utf-8",
    )

    # 2. Generate legacy square + round launcher icons.
    for folder, size in LEGACY_SIZES.items():
        out_dir = RES / folder
        out_dir.mkdir(parents=True, exist_ok=True)

        sq = fit_square(src, size, bg_rgb)
        sq.save(out_dir / "ic_launcher.png", "PNG")

        # Round icon: keep full logo + "BT FitTrack" text inside circular mask.
        rnd_canvas = Image.new("RGBA", (size, size), bg_rgb + (255,))
        inner = max(1, round(size * 0.78))
        logo_small = fit_square(src, inner, bg_rgb)
        rnd_canvas.paste(logo_small, ((size - inner) // 2, (size - inner) // 2), logo_small)
        mask = Image.new("L", (size, size), 0)
        ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
        out_rnd = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        out_rnd.paste(rnd_canvas, (0, 0), mask)
        out_rnd.save(out_dir / "ic_launcher_round.png", "PNG")

    # 3. Generate adaptive icon foregrounds (keep full logo inside 66% safe zone).
    for folder, size in FOREGROUND_SIZES.items():
        out_dir = RES / folder
        out_dir.mkdir(parents=True, exist_ok=True)
        fg = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        inner = max(1, round(size * 0.66))
        logo_fg = fit_square(src, inner, bg_rgb)
        fg.paste(logo_fg, ((size - inner) // 2, (size - inner) // 2), logo_fg)
        fg.save(out_dir / "ic_launcher_foreground.png", "PNG")

    # 4. Replace every generated Android splash.png with matching background + centered unmodified logo.
    splashes = sorted(RES.glob("drawable*/splash.png"))
    for sp in splashes:
        with Image.open(sp) as old:
            w, h = old.size
        canvas = Image.new("RGBA", (w, h), bg_rgb + (255,))
        logo_side = max(1, round(min(w, h) * 0.56))
        logo = fit_square(src, logo_side, bg_rgb)
        canvas.paste(logo, ((w - logo_side) // 2, (h - logo_side) // 2), logo)
        canvas.save(sp, "PNG")
    print(f"Updated {len(splashes)} splash screen image(s).")

    # 5. Match Android 12+ splash background color if styles.xml defines windowSplashScreenBackground.
    for style_xml in RES.glob("values*/styles.xml"):
        txt = style_xml.read_text(encoding="utf-8")
        new_txt = re.sub(
            r'(<item name="android:windowSplashScreenBackground">)[^<]+(</item>)',
            rf"\1{bg_hex}\2",
            txt,
        )
        if new_txt != txt:
            style_xml.write_text(new_txt, encoding="utf-8")


if __name__ == "__main__":
    main()
