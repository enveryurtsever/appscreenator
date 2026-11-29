#!/usr/bin/env python3
"""
Cross-platform local AI scene background generator for AppScreenGenerator.
- Apple Silicon macOS: uses `mflux` (FLUX.1-schnell 4-bit quantized on MLX GPU)
- Windows / Linux: uses `diffusers` (FLUX.1-schnell or SDXL-Turbo on CUDA/CPU)

Includes Quality Control (QC):
- Aspect ratio exact targeting (448x976 draft, 640x1392 final - portrait 0.46)
- Auto letterbox / border bar detection and removal
- Memory cleanup (`mx.clear_cache()`) after every generated slide
"""
import argparse
import json
import os
import platform
import sys
from pathlib import Path
import numpy as np
from PIL import Image


def qc_and_clean_background(pil_img):
    """
    Quality Control:
    1. Detects and trims solid edge bars (letterboxing).
    2. Ensures borderless full-bleed presentation.
    """
    arr = np.array(pil_img.convert("RGB"))
    h, w, _ = arr.shape

    # Row std check (top / bottom)
    row_std = arr.std(axis=1).mean(axis=1)
    top = 0
    while top < int(h * 0.20) and row_std[top] < 10.0:
        top += 1
    bottom = h
    while bottom > int(h * 0.80) and row_std[bottom - 1] < 10.0:
        bottom -= 1

    # Col std check (left / right)
    col_std = arr.std(axis=0).mean(axis=1)
    left = 0
    while left < int(w * 0.15) and col_std[left] < 10.0:
        left += 1
    right = w
    while right > int(w * 0.85) and col_std[right - 1] < 10.0:
        right -= 1

    if top > 2 or bottom < h - 2 or left > 2 or right < w - 2:
        cropped = pil_img.crop((left, top, right, bottom))
        # Resize smoothly back to original dimensions
        return cropped.resize((w, h), Image.Resampling.LANCZOS)

    return pil_img


def save_image(image, out_path_str):
    pil_img = getattr(image, "image", image)
    cleaned = qc_and_clean_background(pil_img)
    out_path = Path(out_path_str)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    cleaned.save(str(out_path), "PNG")
    print(f"[AI] Saved {out_path}", flush=True)


def generate_with_mflux(jobs, steps=4):
    from mflux.models.flux.variants.txt2img.flux import Flux1
    from mflux.models.common.config.model_config import ModelConfig
    import mlx.core as mx

    # Restrict cache to avoid blowing up unified memory
    try:
        mx.set_cache_limit(4 * 1024 * 1024 * 1024) # 4GB cache limit
    except Exception:
        pass

    model_path = os.environ.get("ASG_MFLUX_MODEL", "dhairyashil/FLUX.1-schnell-mflux-4bit")
    print(f"[AI] Loading {model_path} on Apple Silicon MLX...", flush=True)
    flux = Flux1(
        model_config=ModelConfig.schnell(),
        model_path=model_path,
    )

    for idx, job in enumerate(jobs):
        seed = int(job.get("seed", 42 + idx * 17))
        # Exact aspect ratio multiple of 16 (448x976 has aspect ~0.459, matching 1320x2868)
        width = int(job.get("width", 448))
        height = int(job.get("height", 976))
        prompt = job["prompt"]

        print(f"[AI] ({idx + 1}/{len(jobs)}) Generating ({width}x{height}) [Seed: {seed}]...", flush=True)
        image = flux.generate_image(
            seed=seed,
            prompt=prompt,
            num_inference_steps=steps,
            height=height,
            width=width,
        )
        save_image(image, job["output"])

        # Flush MLX memory cache immediately after each slide
        try:
            mx.clear_cache()
        except Exception:
            pass


def generate_with_diffusers(jobs, steps=4):
    import torch
    from diffusers import AutoPipelineForText2Image

    device = "cuda" if torch.cuda.is_available() else ("mps" if torch.backends.mps.is_available() else "cpu")
    dtype = torch.float16 if device != "cpu" else torch.float32
    model_id = os.environ.get("ASG_DIFFUSERS_MODEL", "stabilityai/sdxl-turbo")

    print(f"[AI] Loading {model_id} on {device}...", flush=True)
    pipe = AutoPipelineForText2Image.from_pretrained(model_id, torch_dtype=dtype)
    pipe = pipe.to(device)

    for idx, job in enumerate(jobs):
        seed = int(job.get("seed", 42 + idx * 17))
        width = int(job.get("width", 448))
        height = int(job.get("height", 976))
        prompt = job["prompt"]
        gen = torch.Generator(device=device).manual_seed(seed)

        print(f"[AI] ({idx + 1}/{len(jobs)}) Generating ({width}x{height})...", flush=True)
        img = pipe(
            prompt=prompt,
            num_inference_steps=steps,
            guidance_scale=0.0 if "turbo" in model_id.lower() else 3.5,
            width=width,
            height=height,
            generator=gen,
        ).images[0]
        save_image(img, job["output"])


def main():
    parser = argparse.ArgumentParser(description="Generate local AI scene backdrops")
    parser.add_argument("--jobs", required=True, help="Path to JSON file containing generation jobs")
    parser.add_argument("--steps", type=int, default=3, help="Inference steps (default: 3 for schnell)")
    args = parser.parse_args()

    with open(args.jobs, "r", encoding="utf-8") as f:
        jobs = json.load(f)

    if not jobs:
        print("[AI] No jobs to run.")
        return

    is_apple_silicon = platform.system() == "Darwin" and platform.machine() == "arm64"

    if is_apple_silicon:
        try:
            generate_with_mflux(jobs, steps=args.steps)
            return
        except Exception as e:
            print(f"[AI] Apple Silicon MLX error: {e}", file=sys.stderr, flush=True)
            sys.exit(1)

    generate_with_diffusers(jobs, steps=args.steps)


if __name__ == "__main__":
    main()
