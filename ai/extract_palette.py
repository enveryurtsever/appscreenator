#!/usr/bin/env python3
"""
Extracts the dominant vibrant brandColor and complementary accentColor
directly from an uploaded app logo image using Pillow.
Prints JSON: {"brandColor": "#...", "accentColor": "#..."}
"""
import colorsys
import json
import sys
from PIL import Image


def extract_palette(image_path: str):
    img = Image.open(image_path).convert("RGBA").resize((64, 64), Image.Resampling.LANCZOS)
    pixels = list(img.getdata())

    # 12 hue buckets (30 deg each) weighted by saturation & mid-lightness
    buckets = [{"w": 0.0, "r": 0.0, "g": 0.0, "b": 0.0} for _ in range(12)]
    for r, g, b, a in pixels:
        if a < 140:
            continue
        h, l, s = colorsys.rgb_to_hls(r / 255.0, g / 255.0, b / 255.0)
        if l < 0.08 or l > 0.92 or s < 0.18:
            continue
        idx = int((h * 360) % 360 // 30)
        weight = (0.35 + s * 1.4) * (1.0 - abs(l - 0.5) * 0.9)
        buckets[idx]["w"] += weight
        buckets[idx]["r"] += r * weight
        buckets[idx]["g"] += g * weight
        buckets[idx]["b"] += b * weight

    ranked = sorted(
        [(i, b) for i, b in enumerate(buckets) if b["w"] > 0],
        key=lambda x: x[1]["w"],
        reverse=True,
    )

    if not ranked:
        return {"brandColor": "#4F46E5", "accentColor": "#06B6D4"}

    top_idx, top = ranked[0]
    br = int(round(top["r"] / top["w"]))
    bg = int(round(top["g"] / top["w"]))
    bb = int(round(top["b"] / top["w"]))
    brand_hex = f"#{br:02x}{bg:02x}{bb:02x}"

    # Find strongest distinct secondary hue (>= 60 deg away)
    second = None
    for idx, b in ranked[1:]:
        dist = min(abs(idx - top_idx), 12 - abs(idx - top_idx))
        if dist >= 2:
            second = b
            break

    if second:
        ar = int(round(second["r"] / second["w"]))
        ag = int(round(second["g"] / second["w"]))
        ab = int(round(second["b"] / second["w"]))
        accent_hex = f"#{ar:02x}{ag:02x}{ab:02x}"
    else:
        h, l, s = colorsys.rgb_to_hls(br / 255.0, bg / 255.0, bb / 255.0)
        r2, g2, b2 = colorsys.hls_to_rgb((h + 0.08) % 1.0, min(0.65, l + 0.12), min(0.92, s + 0.1))
        accent_hex = f"#{int(r2*255):02x}{int(g2*255):02x}{int(b2*255):02x}"

    return {"brandColor": brand_hex, "accentColor": accent_hex}


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"brandColor": "#4F46E5", "accentColor": "#06B6D4"}))
        sys.exit(0)
    try:
        print(json.dumps(extract_palette(sys.argv[1])))
    except Exception:
        print(json.dumps({"brandColor": "#4F46E5", "accentColor": "#06B6D4"}))
