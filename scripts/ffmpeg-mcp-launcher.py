#!/usr/bin/env python3
"""
Motion Studio — Launcher for ffmpeg-skill MCP server.
Garante que ffmpeg e ffprobe (incluindo o bundled do Remotion) estejam no PATH
antes de iniciar vendor/ffmpeg-skill/mcp/server.py via stdio JSON-RPC.
"""
import os
import runpy
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
COMPOSITOR_DIR = ROOT / "node_modules" / "@remotion" / "compositor-win32-x64-msvc"
if COMPOSITOR_DIR.is_dir():
    os.environ["PATH"] = f"{COMPOSITOR_DIR}{os.pathsep}{os.environ.get('PATH', '')}"

SERVER_SCRIPT = ROOT / "vendor" / "ffmpeg-skill" / "mcp" / "server.py"
sys.argv = [str(SERVER_SCRIPT), *sys.argv[1:]]
runpy.run_path(str(SERVER_SCRIPT), run_name="__main__")
