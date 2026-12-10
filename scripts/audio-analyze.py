#!/usr/bin/env python3
"""
Motion Studio — Audio Sync Pipeline (librosa + WhisperX)
Execute sempre via ambiente Python 3.12 isolado:
  uv run python scripts/audio-analyze.py beats <audio> --fps 30 --out beats.json
  uv run python scripts/audio-analyze.py transcribe <audio> --lang pt --model small --out-dir out/
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path


def detect_torch_device(requested: str) -> tuple[str, str]:
    import torch

    if requested == "cpu":
        return "cpu", "int8"

    if torch.cuda.is_available():
        try:
            # Testa kernel CUDA real (essencial para GPUs Pascal como GTX 1080 sm_61)
            x = torch.zeros(1, device="cuda") + 1
            _ = float(x.item())
            return "cuda", "float16"
        except Exception as exc:
            print(f"[audio-analyze] CUDA detectado mas incompatível ({exc}); usando CPU.", file=sys.stderr)
            if requested == "cuda":
                raise
    return "cpu", "int8"


def cmd_beats(args: argparse.Namespace) -> int:
    import librosa
    import numpy as np

    audio_path = Path(args.audio).resolve()
    if not audio_path.exists():
        print(f"Arquivo não encontrado: {audio_path}", file=sys.stderr)
        return 1

    y, sr = librosa.load(str(audio_path), sr=None, mono=True)
    duration_s = float(librosa.get_duration(y=y, sr=sr))

    tempo, beat_frames_audio = librosa.beat.beat_track(y=y, sr=sr)
    bpm = float(np.atleast_1d(tempo)[0])
    beats_s = [round(float(t), 4) for t in librosa.frames_to_time(beat_frames_audio, sr=sr)]
    beat_video_frames = [int(round(t * args.fps)) for t in beats_s]

    onset_frames = librosa.onset.onset_detect(y=y, sr=sr)
    onsets_s = [round(float(t), 4) for t in librosa.frames_to_time(onset_frames, sr=sr)]

    # Energia RMS amostrada por frame de vídeo (0.0..1.0)
    total_video_frames = max(1, int(round(duration_s * args.fps)))
    hop = max(1, int(round(sr / args.fps)))
    rms = librosa.feature.rms(y=y, frame_length=max(2048, hop * 2), hop_length=hop)[0]
    max_rms = float(np.max(rms)) if len(rms) and float(np.max(rms)) > 0 else 1.0
    norm_rms = [round(float(v / max_rms), 4) for v in rms[:total_video_frames]]

    payload = {
        "audio": str(audio_path),
        "sample_rate": int(sr),
        "duration_s": round(duration_s, 4),
        "fps": args.fps,
        "bpm": round(bpm, 2),
        "beat_count": len(beats_s),
        "beats_s": beats_s,
        "beat_frames": beat_video_frames,
        "onsets_s": onsets_s,
        "energy_per_frame": norm_rms,
    }

    if args.out:
        out_path = Path(args.out)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
        print(f"OK beats -> {out_path} (bpm={payload['bpm']}, beats={payload['beat_count']}, duration={payload['duration_s']}s)")
    else:
        print(json.dumps(payload, indent=2, ensure_ascii=False))
    return 0


def format_srt_time(seconds: float) -> str:
    ms_total = max(0, int(round(seconds * 1000)))
    h = ms_total // 3_600_000
    m = (ms_total % 3_600_000) // 60_000
    s = (ms_total % 60_000) // 1000
    ms = ms_total % 1000
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def cmd_transcribe(args: argparse.Namespace) -> int:
    import whisperx

    audio_path = Path(args.audio).resolve()
    if not audio_path.exists():
        print(f"Arquivo não encontrado: {audio_path}", file=sys.stderr)
        return 1

    device, auto_compute = detect_torch_device(args.device)
    compute_type = auto_compute if args.compute_type == "auto" else args.compute_type

    model = whisperx.load_model(args.model, device, compute_type=compute_type, language=args.lang)
    audio = whisperx.load_audio(str(audio_path))
    result = model.transcribe(audio, batch_size=args.batch_size)
    detected_lang = result.get("language") or args.lang or "en"

    if not args.no_align and result.get("segments"):
        try:
            align_model, metadata = whisperx.load_align_model(language_code=detected_lang, device=device)
            result = whisperx.align(result["segments"], align_model, metadata, audio, device, return_char_alignments=False)
        except Exception as exc:
            print(f"[audio-analyze] Aviso: alinhamento palavra-a-palavra falhou ({exc}); mantendo segmentos.", file=sys.stderr)

    segments = result.get("segments", [])
    words = []
    srt_lines = []
    for i, seg in enumerate(segments, 1):
        start = float(seg.get("start", 0.0))
        end = float(seg.get("end", start))
        text = str(seg.get("text", "")).strip()
        srt_lines.append(f"{i}\n{format_srt_time(start)} --> {format_srt_time(end)}\n{text}\n")
        for w in seg.get("words", []) or []:
            if "start" in w and "end" in w:
                words.append({
                    "word": w.get("word", ""),
                    "start": round(float(w["start"]), 4),
                    "end": round(float(w["end"]), 4),
                    "score": round(float(w.get("score", 1.0)), 4),
                })

    out_dir = Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    stem = audio_path.stem
    json_path = out_dir / f"{stem}.transcript.json"
    srt_path = out_dir / f"{stem}.srt"

    payload = {
        "audio": str(audio_path),
        "device": device,
        "compute_type": compute_type,
        "language": detected_lang,
        "segment_count": len(segments),
        "word_count": len(words),
        "segments": segments,
        "words": words,
    }
    json_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    srt_path.write_text("\n".join(srt_lines), encoding="utf-8")
    print(f"OK transcribe -> {json_path} & {srt_path} (device={device}, segments={len(segments)}, words={len(words)})")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Motion Studio Audio Sync Pipeline")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_beats = sub.add_parser("beats", help="Extrai BPM, beats e energia por frame via librosa")
    p_beats.add_argument("audio", help="Caminho do arquivo de áudio")
    p_beats.add_argument("--fps", type=int, default=30, help="FPS do vídeo alvo")
    p_beats.add_argument("--out", help="Arquivo JSON de saída")
    p_beats.set_defaults(func=cmd_beats)

    p_tr = sub.add_parser("transcribe", help="Transcreve e alinha timestamps por palavra via WhisperX")
    p_tr.add_argument("audio", help="Caminho do arquivo de áudio/narração")
    p_tr.add_argument("--lang", default=None, help="Código do idioma (ex: pt, en)")
    p_tr.add_argument("--model", default="small", help="Modelo Whisper (tiny, base, small, medium, large-v3)")
    p_tr.add_argument("--device", default="auto", choices=["auto", "cuda", "cpu"])
    p_tr.add_argument("--compute-type", default="auto")
    p_tr.add_argument("--batch-size", type=int, default=8)
    p_tr.add_argument("--no-align", action="store_true")
    p_tr.add_argument("--out-dir", default=".", help="Diretório para .transcript.json e .srt")
    p_tr.set_defaults(func=cmd_transcribe)

    args = parser.parse_args()
    return args.func(args)


if __name__ == "__main__":
    raise SystemExit(main())
