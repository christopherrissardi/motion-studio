#!/usr/bin/env python3
"""
Motion Studio Enterprise — Procedural Cinema SFX Synthesizer (100% CC0 / Original)
Gera efeitos sonoros cinematográficos determinísticos em WAV 48kHz estéreo usando numpy + scipy + soundfile.
Zero risco de copyright — 100% seguro para canais monetizados.

Uso:
  uv run python scripts/sfx-synth.py --preset whoosh --duration 0.6 --out productions/<slug>/audio/sfx/whoosh.wav
  uv run python scripts/sfx-synth.py --pack --out-dir productions/<slug>/audio/sfx
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfilt
import soundfile as sf

SR = 48000


def _stereo_widen(mono: np.ndarray, delay_ms: float = 4.0) -> np.ndarray:
    delay_samples = max(1, int(SR * delay_ms / 1000.0))
    right = np.concatenate([np.zeros(delay_samples, dtype=np.float64), mono[:-delay_samples]])
    return np.stack([mono, right], axis=-1)


def _normalize(audio: np.ndarray, peak: float = 0.88) -> np.ndarray:
    mx = float(np.max(np.abs(audio))) if audio.size else 1.0
    if mx > 1e-9:
        audio = audio * (peak / mx)
    return audio.astype(np.float32)


def _bandpass(x: np.ndarray, low_hz: float, high_hz: float, order: int = 4) -> np.ndarray:
    nyq = SR * 0.5
    lo = max(20.0, min(low_hz, nyq - 100.0)) / nyq
    hi = max(lo * nyq + 40.0, min(high_hz, nyq - 50.0)) / nyq
    sos = butter(order, [lo, hi], btype="bandpass", output="sos")
    return sosfilt(sos, x)


def _lowpass(x: np.ndarray, cutoff_hz: float, order: int = 4) -> np.ndarray:
    nyq = SR * 0.5
    cut = max(30.0, min(cutoff_hz, nyq - 50.0)) / nyq
    sos = butter(order, cut, btype="lowpass", output="sos")
    return sosfilt(sos, x)


def synth_whoosh(duration: float, seed: int, freq: float) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = max(1, int(SR * duration))
    t = np.linspace(0.0, duration, n, endpoint=False)
    noise = rng.standard_normal(n)
    env = np.sin(np.pi * (t / duration)) ** 1.6
    # Sweep em 3 bandas para dar sensação cinematográfica de ar deslocado
    low = _bandpass(noise, 140, 620) * (1.0 - 0.5 * (t / duration))
    mid = _bandpass(noise, 550, 2600) * env
    high = _bandpass(noise, 1800, 6200) * (env ** 2)
    tone = np.sin(2 * np.pi * (freq * (0.6 + 0.9 * env)) * t) * 0.14 * env
    mono = (low * 0.45 + mid * 0.85 + high * 0.55 + tone) * env
    return _normalize(_stereo_widen(mono, 5.5), 0.85)


def synth_riser(duration: float, seed: int, freq: float) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = max(1, int(SR * duration))
    t = np.linspace(0.0, duration, n, endpoint=False)
    p = t / duration
    # Pitch exponencial ascendente + ruído filtrado crescendo até o corte
    inst_freq = freq * (2.0 ** (2.6 * p))
    phase = 2.0 * np.pi * np.cumsum(inst_freq) / SR
    saw_like = np.sin(phase) + 0.45 * np.sin(2 * phase) + 0.22 * np.sin(3 * phase)
    noise = _bandpass(rng.standard_normal(n), 400, 5200) * (p ** 2.2)
    env = (p ** 1.8) * np.minimum(1.0, (1.0 - p) * 28.0)
    mono = (saw_like * 0.55 + noise * 0.75) * env
    return _normalize(_stereo_widen(mono, 6.0), 0.86)


def synth_sub_drop(duration: float, seed: int, freq: float) -> np.ndarray:
    n = max(1, int(SR * duration))
    t = np.linspace(0.0, duration, n, endpoint=False)
    p = t / duration
    # Sub grave caindo de ~115Hz para ~32Hz com ataque punchy
    f0 = max(90.0, min(freq, 150.0))
    inst_freq = 32.0 + (f0 - 32.0) * np.exp(-4.2 * p)
    phase = 2.0 * np.pi * np.cumsum(inst_freq) / SR
    attack = np.minimum(1.0, t / 0.006)
    decay = np.exp(-2.8 * p) * (1.0 - p ** 6)
    sub = np.sin(phase) + 0.25 * np.tanh(1.8 * np.sin(phase))
    mono = sub * attack * decay
    return _normalize(_stereo_widen(mono, 1.5), 0.90)


def synth_impact(duration: float, seed: int, freq: float) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = max(1, int(SR * duration))
    t = np.linspace(0.0, duration, n, endpoint=False)
    p = t / duration
    # Corpo grave + transiente metálico + cauda de explosão controlada
    inst_freq = 36.0 + 130.0 * np.exp(-16.0 * t)
    phase = 2.0 * np.pi * np.cumsum(inst_freq) / SR
    body = np.sin(phase) * np.exp(-3.4 * p)
    transient = _bandpass(rng.standard_normal(n), 900, 7500) * np.exp(-48.0 * t)
    tail = _lowpass(rng.standard_normal(n), 950) * np.exp(-4.5 * p) * 0.45
    attack = np.minimum(1.0, t / 0.003)
    mono = (body * 0.9 + transient * 1.1 + tail) * attack
    return _normalize(_stereo_widen(mono, 4.5), 0.90)


def synth_ui_pop(duration: float, seed: int, freq: float) -> np.ndarray:
    n = max(1, int(SR * duration))
    t = np.linspace(0.0, duration, n, endpoint=False)
    base = max(260.0, freq)
    inst_freq = base * (1.0 + 0.75 * np.exp(-28.0 * t))
    phase = 2.0 * np.pi * np.cumsum(inst_freq) / SR
    env = np.minimum(1.0, t / 0.003) * np.exp(-22.0 * t)
    mono = (np.sin(phase) + 0.3 * np.sin(2.0 * phase)) * env
    return _normalize(_stereo_widen(mono, 1.8), 0.80)


def synth_glitch(duration: float, seed: int, freq: float) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = max(1, int(SR * duration))
    t = np.linspace(0.0, duration, n, endpoint=False)
    mono = np.zeros(n, dtype=np.float64)
    slices = max(4, int(duration / 0.035))
    step = n // slices
    for i in range(slices):
        a = i * step
        b = min(n, (i + 1) * step)
        if rng.random() < 0.25:
            continue
        f = rng.uniform(180.0, 2400.0)
        seg_t = t[a:b]
        burst = np.sign(np.sin(2 * np.pi * f * seg_t)) * 0.45 + rng.standard_normal(b - a) * 0.35
        mono[a:b] = _bandpass(burst, 350, 6800) * rng.uniform(0.4, 1.0)
    fade = np.minimum(1.0, np.minimum(t / 0.005, (duration - t) / 0.015))
    return _normalize(_stereo_widen(mono * fade, 3.0), 0.82)


def synth_sparkle(duration: float, seed: int, freq: float) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = max(1, int(SR * duration))
    t = np.linspace(0.0, duration, n, endpoint=False)
    ratios = [1.0, 1.25, 1.5, 2.0, 2.5, 3.0]
    base = max(440.0, freq)
    mono = np.zeros(n, dtype=np.float64)
    for idx, r in enumerate(ratios):
        onset = idx * (duration * 0.06)
        dt = np.maximum(0.0, t - onset)
        active = (t >= onset).astype(np.float64)
        env = active * np.minimum(1.0, dt / 0.008) * np.exp(-4.5 * dt)
        detune = 1.0 + rng.uniform(-0.004, 0.004)
        mono += np.sin(2 * np.pi * (base * r * detune) * dt) * env * (0.6 / (idx + 1))
    return _normalize(_stereo_widen(mono, 7.0), 0.80)


def synth_heartbeat(duration: float, seed: int, freq: float) -> np.ndarray:
    n = max(1, int(SR * duration))
    t = np.linspace(0.0, duration, n, endpoint=False)
    mono = np.zeros(n, dtype=np.float64)
    for beat_t, amp in [(0.05, 1.0), (0.28, 0.68)]:
        dt = np.maximum(0.0, t - beat_t)
        active = (t >= beat_t).astype(np.float64)
        inst_f = 42.0 + 48.0 * np.exp(-22.0 * dt)
        phase = 2.0 * np.pi * np.cumsum(inst_f * active) / SR
        env = active * np.minimum(1.0, dt / 0.008) * np.exp(-12.0 * dt)
        mono += np.sin(phase) * env * amp
    return _normalize(_stereo_widen(mono, 2.0), 0.86)


def synth_shimmer_pad(duration: float, seed: int, freq: float) -> np.ndarray:
    n = max(1, int(SR * duration))
    t = np.linspace(0.0, duration, n, endpoint=False)
    base = max(110.0, min(freq, 440.0))
    # Acorde aberto cinematográfico (root, quinta, nona, oitava) com modulação lenta
    chord = [1.0, 1.5, 2.0, 2.25]
    mono = np.zeros(n, dtype=np.float64)
    for idx, r in enumerate(chord):
        lfo = 0.85 + 0.15 * np.sin(2 * np.pi * (0.22 + 0.09 * idx) * t + idx)
        mono += np.sin(2 * np.pi * (base * r) * t) * lfo * (0.35 / (1 + 0.25 * idx))
    fade_in = np.minimum(1.0, t / min(1.2, duration * 0.25))
    fade_out = np.minimum(1.0, (duration - t) / min(1.4, duration * 0.28))
    mono = _lowpass(mono * fade_in * fade_out, 2400)
    return _normalize(_stereo_widen(mono, 11.0), 0.65)


PRESETS = {
    "whoosh": (synth_whoosh, 0.55, 240.0),
    "riser": (synth_riser, 1.8, 160.0),
    "sub_drop": (synth_sub_drop, 1.2, 115.0),
    "impact": (synth_impact, 0.9, 120.0),
    "ui_pop": (synth_ui_pop, 0.18, 420.0),
    "glitch": (synth_glitch, 0.35, 500.0),
    "sparkle": (synth_sparkle, 0.85, 520.0),
    "heartbeat": (synth_heartbeat, 0.85, 60.0),
    "shimmer_pad": (synth_shimmer_pad, 6.0, 196.0),
}


def main() -> int:
    parser = argparse.ArgumentParser(description="Motion Studio Procedural Cinema SFX Synthesizer (CC0)")
    parser.add_argument("--preset", choices=sorted(PRESETS.keys()), help="Preset de SFX")
    parser.add_argument("--duration", type=float, default=None, help="Duração em segundos")
    parser.add_argument("--freq", type=float, default=None, help="Frequência base em Hz")
    parser.add_argument("--seed", type=int, default=42, help="Seed determinística")
    parser.add_argument("--out", help="Arquivo WAV de saída")
    parser.add_argument("--pack", action="store_true", help="Gera todos os presets padrão em --out-dir")
    parser.add_argument("--out-dir", default=".", help="Diretório de saída para --pack")
    args = parser.parse_args()

    generated = []
    if args.pack:
        out_dir = Path(args.out_dir).resolve()
        out_dir.mkdir(parents=True, exist_ok=True)
        for name, (fn, def_dur, def_freq) in PRESETS.items():
            dur = args.duration if args.duration is not None else def_dur
            freq = args.freq if args.freq is not None else def_freq
            wav = fn(dur, args.seed, freq)
            p = out_dir / f"{name}.wav"
            sf.write(str(p), wav, SR, subtype="PCM_16")
            generated.append({"preset": name, "path": str(p), "duration_s": round(len(wav) / SR, 3), "sample_rate": SR, "license": "CC0-Procedural-Studio"})
    else:
        if not args.preset or not args.out:
            parser.error("Informe --preset <nome> --out <arquivo.wav> ou use --pack --out-dir <dir>")
        fn, def_dur, def_freq = PRESETS[args.preset]
        dur = args.duration if args.duration is not None else def_dur
        freq = args.freq if args.freq is not None else def_freq
        wav = fn(dur, args.seed, freq)
        out_path = Path(args.out).resolve()
        out_path.parent.mkdir(parents=True, exist_ok=True)
        sf.write(str(out_path), wav, SR, subtype="PCM_16")
        generated.append({"preset": args.preset, "path": str(out_path), "duration_s": round(len(wav) / SR, 3), "sample_rate": SR, "license": "CC0-Procedural-Studio"})

    print(json.dumps({"ok": True, "count": len(generated), "files": generated}, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
