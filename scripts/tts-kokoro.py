#!/usr/bin/env python3
"""
Motion Studio Enterprise — Commercial-Safe Local Neural TTS (Kokoro-82M / Apache 2.0)
Gera narração neural 100% offline e comercialmente segura (PT-BR, EN-US, EN-GB, ES, FR, JA).
Modelos v1.0 são armazenados em tools/kokoro/ (ignorado pelo git) e baixados automaticamente
do release oficial thewh1teagle/kokoro-onnx quando ausentes.

Uso:
  uv run python scripts/tts-kokoro.py --check
  uv run python scripts/tts-kokoro.py --text "Olá mundo!" --voice pf_dora --lang pt-br --out productions/<slug>/audio/voice.wav
  uv run python scripts/tts-kokoro.py --lines-json lines.json --out-dir productions/<slug>/audio/lines
"""
from __future__ import annotations

import argparse
import json
import sys
import urllib.request
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[1]
MODEL_DIR = ROOT / "tools" / "kokoro"
MODEL_FILE = MODEL_DIR / "kokoro-v1.0.onnx"
VOICES_FILE = MODEL_DIR / "voices-v1.0.bin"

RELEASE_BASE = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0"
MODEL_URL = f"{RELEASE_BASE}/kokoro-v1.0.onnx"
VOICES_URL = f"{RELEASE_BASE}/voices-v1.0.bin"

RECOMMENDED_VOICES = {
    "pt-br": ["pf_dora", "pm_alex", "pm_santa"],
    "en-us": ["af_heart", "af_bella", "af_sky", "am_michael", "am_adam"],
    "en-gb": ["bf_emma", "bm_george"],
    "es": ["ef_dora", "em_alex"],
}


def download_file(url: str, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(dest.suffix + ".part")
    print(f"[tts-kokoro] Baixando {dest.name} de {url} ...", file=sys.stderr)
    req = urllib.request.Request(url, headers={"User-Agent": "MotionStudioEnterprise/2.0"})
    with urllib.request.urlopen(req, timeout=180) as resp, tmp.open("wb") as out:
        while True:
            chunk = resp.read(1024 * 512)
            if not chunk:
                break
            out.write(chunk)
    tmp.replace(dest)
    print(f"[tts-kokoro] Salvo: {dest} ({dest.stat().st_size / (1024 * 1024):.1f} MB)", file=sys.stderr)


def ensure_models(auto_download: bool = True) -> tuple[Path, Path]:
    if not MODEL_FILE.exists():
        if not auto_download:
            raise FileNotFoundError(f"Modelo Kokoro ausente: {MODEL_FILE}")
        download_file(MODEL_URL, MODEL_FILE)
    if not VOICES_FILE.exists():
        if not auto_download:
            raise FileNotFoundError(f"Arquivo de vozes Kokoro ausente: {VOICES_FILE}")
        download_file(VOICES_URL, VOICES_FILE)
    return MODEL_FILE, VOICES_FILE


def resolve_voice(kokoro, voice_spec: str):
    # Permite blend ponderado: "pf_dora:0.7,pm_alex:0.3"
    if "," not in voice_spec and ":" not in voice_spec:
        return voice_spec
    parts = [p.strip() for p in voice_spec.split(",") if p.strip()]
    blended = None
    total_w = 0.0
    for part in parts:
        if ":" in part:
            name, w_str = part.split(":", 1)
            w = float(w_str)
        else:
            name, w = part, 1.0
        style = kokoro.get_voice_style(name.strip())
        blended = style * w if blended is None else blended + style * w
        total_w += w
    return blended / max(total_w, 1e-6)


def main() -> int:
    parser = argparse.ArgumentParser(description="Motion Studio Commercial-Safe Kokoro-82M TTS (Apache 2.0)")
    parser.add_argument("--check", action="store_true", help="Verifica runtime kokoro-onnx e status dos pesos locais")
    parser.add_argument("--download-models", action="store_true", help="Baixa kokoro-v1.0.onnx e voices-v1.0.bin para tools/kokoro/")
    parser.add_argument("--text", help="Texto para sintetizar")
    parser.add_argument("--voice", default="pf_dora", help="Voz Kokoro (ex: pf_dora, pm_alex, af_heart ou blend pf_dora:0.7,pm_alex:0.3)")
    parser.add_argument("--lang", default="pt-br", help="Idioma (ex: pt-br, en-us, en-gb, es)")
    parser.add_argument("--speed", type=float, default=1.02, help="Velocidade da fala (0.7 a 1.4)")
    parser.add_argument("--out", help="Arquivo WAV de saída")
    parser.add_argument("--lines-json", help="JSON com lista [{id, text, voice, lang, speed}] para síntese em lote")
    parser.add_argument("--out-dir", help="Diretório de saída para --lines-json")
    parser.add_argument("--no-download", action="store_true", help="Não baixar pesos automaticamente")
    args = parser.parse_args()

    import kokoro_onnx
    from kokoro_onnx import Kokoro

    if args.check:
        info = {
            "ok": True,
            "engine": "kokoro-82m",
            "license": "Apache-2.0 (commercial-safe)",
            "kokoro_onnx_module": getattr(kokoro_onnx, "__file__", "installed"),
            "model_dir": str(MODEL_DIR),
            "model_present": MODEL_FILE.exists(),
            "voices_present": VOICES_FILE.exists(),
            "recommended_voices": RECOMMENDED_VOICES,
        }
        print(json.dumps(info, indent=2, ensure_ascii=False))
        return 0

    if args.download_models:
        ensure_models(auto_download=True)
        print(json.dumps({"ok": True, "model": str(MODEL_FILE), "voices": str(VOICES_FILE)}, indent=2))
        return 0

    model_path, voices_path = ensure_models(auto_download=not args.no_download)
    kokoro = Kokoro(str(model_path), str(voices_path))

    if args.lines_json:
        if not args.out_dir:
            parser.error("--lines-json requer --out-dir")
        lines = json.loads(Path(args.lines_json).read_text(encoding="utf-8"))
        out_dir = Path(args.out_dir).resolve()
        out_dir.mkdir(parents=True, exist_ok=True)
        outputs = []
        for idx, item in enumerate(lines, 1):
            lid = item.get("id") or f"L{idx:02d}"
            voice = resolve_voice(kokoro, item.get("voice") or args.voice)
            lang = item.get("lang") or args.lang
            speed = float(item.get("speed") or args.speed)
            samples, sr = kokoro.create(item["text"], voice=voice, speed=speed, lang=lang)
            out_wav = out_dir / f"{lid}.wav"
            sf.write(str(out_wav), np.asarray(samples, dtype=np.float32), sr, subtype="PCM_16")
            outputs.append({"id": lid, "path": str(out_wav), "duration_s": round(len(samples) / sr, 3), "sample_rate": sr})
        print(json.dumps({"ok": True, "engine": "kokoro-82m", "license": "Apache-2.0", "count": len(outputs), "files": outputs}, indent=2, ensure_ascii=False))
        return 0

    if not args.text or not args.out:
        parser.error("Informe --text '...' --out <arquivo.wav>, ou --lines-json, ou --check")

    voice = resolve_voice(kokoro, args.voice)
    samples, sr = kokoro.create(args.text, voice=voice, speed=args.speed, lang=args.lang)
    out_path = Path(args.out).resolve()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(out_path), np.asarray(samples, dtype=np.float32), sr, subtype="PCM_16")
    print(
        json.dumps(
            {
                "ok": True,
                "engine": "kokoro-82m",
                "license": "Apache-2.0",
                "voice": args.voice,
                "lang": args.lang,
                "path": str(out_path),
                "duration_s": round(len(samples) / sr, 3),
                "sample_rate": sr,
            },
            indent=2,
            ensure_ascii=False,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
