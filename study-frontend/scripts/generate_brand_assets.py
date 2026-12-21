"""Regenerate public EUREKA raster branding from euki.svg. Requires Pillow."""
from pathlib import Path
import math
import re
import xml.etree.ElementTree as ET

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
FONTS = ROOT / "src/assets/fonts"
SCALE = 3


def path_points(data):
    """Read the M/L/Q/Z path subset used in the original Euki icon."""
    tokens = re.findall(r"[A-Za-z]|-?\d+(?:\.\d+)?", data)
    paths, points, pos, start = [], [], (0, 0), (0, 0)
    i = 0
    while i < len(tokens):
        command = tokens[i]
        i += 1
        if command == "Z":
            points.append(start)
            continue
        count = 4 if command == "Q" else 2
        values = list(map(float, tokens[i:i + count]))
        i += count
        if command == "M":
            if points:
                paths.append(points)
            pos = start = tuple(values)
            points = [pos]
        elif command == "L":
            pos = tuple(values)
            points.append(pos)
        elif command == "Q":
            cx, cy, x, y = values
            px, py = pos
            for step in range(1, 25):
                t = step / 24
                points.append(((1-t)**2*px + 2*(1-t)*t*cx + t*t*x,
                               (1-t)**2*py + 2*(1-t)*t*cy + t*t*y))
            pos = (x, y)
        else:
            raise ValueError(f"Unsupported path command {command}")
    if points:
        paths.append(points)
    return paths


def mascot(size):
    width, height = size
    image = Image.new("RGBA", (width*SCALE, height*SCALE))
    draw = ImageDraw.Draw(image)
    scale = min(width/180, height/170)*SCALE
    ox, oy = (width*SCALE-180*scale)/2, (height*SCALE-170*scale)/2
    def point(p):
        return (ox+p[0]*scale, oy+p[1]*scale)
    def visit(element, inherited):
        style = {**inherited, **element.attrib}
        tag = element.tag.split("}")[-1]
        fill = style.get("fill", "black")
        fill = None if fill == "none" else fill
        stroke = style.get("stroke")
        thickness = max(1, round(float(style.get("stroke-width", 1))*scale))
        if tag == "path":
            for path in path_points(style["d"]):
                pts = [point(p) for p in path]
                if fill and len(pts) > 2:
                    draw.polygon(pts, fill=fill)
                if stroke:
                    draw.line(pts, fill=stroke, width=thickness, joint="curve")
                    radius = thickness/2
                    for x, y in (pts[0], pts[-1]):
                        draw.ellipse((x-radius, y-radius, x+radius, y+radius), fill=stroke)
        elif tag in ("ellipse", "circle"):
            x, y = float(style["cx"]), float(style["cy"])
            rx = float(style.get("rx", style.get("r", 0)))
            ry = float(style.get("ry", style.get("r", 0)))
            draw.ellipse((*point((x-rx, y-ry)), *point((x+rx, y+ry))),
                         fill=fill, outline=None if stroke in (None, "none") else stroke,
                         width=thickness)
        for child in element:
            visit(child, style)
    visit(ET.parse(PUBLIC / "euki.svg").getroot(), {})
    return image.resize(size, Image.Resampling.LANCZOS)


def icon(size, opaque=False):
    base = Image.new("RGBA", (size*SCALE, size*SCALE), "#fff8e7" if opaque else (0, 0, 0, 0))
    draw = ImageDraw.Draw(base)
    inset = size*SCALE*.04
    draw.rounded_rectangle((inset, inset, size*SCALE-inset, size*SCALE-inset),
                           radius=size*SCALE*.22, fill="#fff0bc")
    mark = mascot((round(size*SCALE*.91), round(size*SCALE*.86)))
    base.alpha_composite(mark, ((base.width-mark.width)//2, (base.height-mark.height)//2))
    return base.resize((size, size), Image.Resampling.LANCZOS)


def social():
    w, h = 1200, 630
    im = Image.new("RGB", (w*SCALE, h*SCALE), "#fff8e7")
    d = ImageDraw.Draw(im)
    def box(coords):
        return tuple(round(n*SCALE) for n in coords)
    def rounded(coords, radius, color, outline=None, width=1):
        d.rounded_rectangle(box(coords), radius=radius*SCALE, fill=color,
                            outline=outline, width=width*SCALE)
    def font(name, size):
        return ImageFont.truetype(str(FONTS / name), size*SCALE)
    heading = "bricolage-grotesque.woff2"
    body = "dm-sans.woff2"
    # Quiet dotted paper, with a framed mascot panel.
    for x in range(18, w, 28):
        for y in range(18, h, 28):
            d.ellipse(box((x, y, x+2, y+2)), fill="#e9dfc7")
    rounded((715, 60, 1144, 570), 36, "#eee9ff", "#292b35", 3)
    rounded((731, 76, 1128, 554), 27, "#e0d7ff", "#b7a8ef", 2)
    d.ellipse(box((770, 122, 1090, 442)), fill="#fff0bc", outline="#c5b5fa", width=3*SCALE)
    art = mascot((365*SCALE, 345*SCALE))
    im.paste(art, (int(747*SCALE), int(133*SCALE)), art)
    rounded((811, 483, 1051, 526), 21, "#fffefa", "#292b35", 2)
    d.text((931*SCALE, 504*SCALE), "MEET EKI", font=font(body, 17), fill="#574397", anchor="mm")
    rounded((64, 66, 270, 105), 19, "#eee9ff")
    d.text((82*SCALE, 75*SCALE), "THE CURIOSITY CLUB", font=font(body, 16), fill="#574397")
    d.text((60*SCALE, 140*SCALE), "EUREKA!", font=font(heading, 108), fill="#6851d5")
    d.text((66*SCALE, 285*SCALE), "AI Study Companion", font=font(heading, 45), fill="#292b35")
    d.text((68*SCALE, 363*SCALE), "Turn notes and PDFs into study tools.", font=font(body, 25), fill="#62636f")
    x = 68
    for label, width, color in [("Summaries", 145, "#fff0bc"), ("Quizzes", 115, "#e1f4eb"),
                                ("Flashcards", 151, "#ffebe2")]:
        rounded((x, 446, x+width, 488), 20, color, "#e4dfd4")
        d.text(((x+width/2)*SCALE, 467*SCALE), label, font=font(body, 17), fill="#292b35", anchor="mm")
        x += width+10
    d.text((68*SCALE, 550*SCALE), "eureka-pearl.vercel.app", font=font(body, 19), fill="#574397")
    return im.resize((w, h), Image.Resampling.LANCZOS)


if __name__ == "__main__":
    for size in (192, 512):
        icon(size).save(PUBLIC / f"logo{size}.png", optimize=True)
    icon(180, opaque=True).convert("RGB").save(PUBLIC / "apple-touch-icon.png", optimize=True)
    icon(256).save(PUBLIC / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
    social().save(PUBLIC / "og-eureka.png", optimize=True)
