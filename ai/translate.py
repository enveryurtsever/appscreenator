#!/usr/bin/env python3
"""
100% local, free offline neural translation for AppScreenGenerator using argostranslate.
Automatically downloads open-source Argos language packs on first use and caches them locally.
Works identically on macOS and Windows.
"""
import argparse
import json
import sys


def ensure_package(from_code: str, to_code: str):
    import argostranslate.package
    import argostranslate.translate

    try:
        installed = argostranslate.translate.get_installed_languages()
        src = next((l for l in installed if l.code == from_code), None)
        if src:
            tgt = next((t for t in src.translations_from if t.to_lang.code == to_code), None)
            if tgt:
                return

        # Attempt to update package index once (safe against offline infinite recursion)
        try:
            argostranslate.package.update_package_index()
        except Exception:
            return

        if getattr(argostranslate.package, 'package_index', None) is None:
            return

        available = argostranslate.package.get_available_packages()
        pkg = next((p for p in available if p.from_code == from_code and p.to_code == to_code), None)
        if pkg:
            print(f"[Translate] Downloading free offline pack {from_code}->{to_code}...", file=sys.stderr, flush=True)
            argostranslate.package.install_from_path(pkg.download())
        elif from_code != "en" and to_code != "en":
            # Pivot through English if direct pair doesn't exist
            ensure_package(from_code, "en")
            ensure_package("en", to_code)
    except Exception as e:
        print(f"[Translate] Offline package check skipped: {e}", file=sys.stderr, flush=True)


def translate_text(text: str, from_code: str, to_code: str, preserve_two_lines: bool = False) -> str:
    if not text or not text.strip() or from_code == to_code:
        return text
    import argostranslate.translate

    # Translate full phrase in context (prevents single-word seq2seq repetition)
    flat = " ".join(part.strip() for part in text.split("\n") if part.strip())
    try:
        translated = argostranslate.translate.translate(flat, from_code, to_code) or flat
    except Exception:
        translated = flat

    if preserve_two_lines and "\n" in text:
        words = translated.split()
        if len(words) >= 3:
            mid = (len(words) + 1) // 2
            return " ".join(words[:mid]) + "\n" + " ".join(words[mid:])
    return translated


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, help="JSON file with {fromLang, toLang, slides}")
    parser.add_argument("--output", required=True, help="Output JSON path for translated slides")
    args = parser.parse_args()

    with open(args.input, "r", encoding="utf-8") as f:
        payload = json.load(f)

    from_lang = payload.get("fromLang", "en")
    to_lang = payload.get("toLang", "en")
    slides = payload.get("slides", [])

    if from_lang != to_lang:
        ensure_package(from_lang, to_lang)

    fields = ["eyebrow", "headline", "subtitle", "laurelText", "calloutTitle", "calloutSub"]
    translated_slides = []

    for s in slides:
        copy = dict(s)
        if from_lang != to_lang:
            for field in fields:
                if copy.get(field):
                    copy[field] = translate_text(
                        str(copy[field]), from_lang, to_lang, preserve_two_lines=(field == "headline")
                    )
            if isinstance(copy.get("badges"), list):
                copy["badges"] = [translate_text(str(b), from_lang, to_lang) for b in copy["badges"]]
        translated_slides.append(copy)

    with open(args.output, "w", encoding="utf-8") as f:
        json.dump(translated_slides, f, ensure_ascii=False, indent=2)


if __name__ == "__main__":
    main()
