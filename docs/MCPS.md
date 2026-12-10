# MCPs & Ferramentas Locais do Motion Studio

Todos os servidores MCP deste estúdio são **restritos ao workspace `motion-studio`** — nenhuma configuração global em `~/.gemini/config/` ou `~/.config/opencode/` é alterada.

## 1. `ffmpeg-skill` (Ativo por Padrão)
- **Origem:** `vendor/ffmpeg-skill/mcp/server.py` (Python stdlib puro, executando no `.venv` Python 3.12 local).
- **Ferramentas:** 12 ferramentas core anunciadas por padrão (economia de tokens) + 41 ferramentas FFmpeg invocáveis sob demanda (cortes, legendas, loudness `-14 LUFS`, reframe `16:9 ↔ 9:16`, exports sociais).
- **Onde está ativo:**
  - **Antigravity:** `.agents/plugins/motion-studio/mcp_config.json`
  - **OpenCode:** `opencode.jsonc` (`mcp.servers.ffmpeg-skill.enabled: true`)

## 2. `blender-mcp` (Pronto para Ativar — Requer Blender Desktop)
O roteador `blender-director` e todas as **94 sub-skills** estão instalados localmente em `vendor/blender-skills/.claude/skills/`.
Para ativar o MCP 3D quando o Blender desktop estiver instalado:
1. Instale o Blender (https://www.blender.org/download/) e o addon `blender-mcp` ouvindo em `localhost:9876`.
2. **OpenCode:** troque `"enabled": false` para `"enabled": true` em `opencode.jsonc` (`mcp.servers.blender`).
3. **Antigravity:** adicione ao bloco `mcpServers` em `.agents/plugins/motion-studio/mcp_config.json`:
   ```json
   "blender": {
     "command": "cmd",
     "args": ["/c", "uvx", "--python", "3.11", "blender-mcp"],
     "env": {
       "BLENDER_HOST": "localhost",
       "BLENDER_PORT": "9876",
       "UV_PYTHON_PREFERENCE": "only-managed",
       "DISABLE_TELEMETRY": "true"
     }
   }
   ```

## 3. `effectcraft` (Ativo por Padrão — Binário Portátil Windows x64)
- **Localização:** `tools/effectcraft/effectcraft-0.26.0-windows-x64-portable/` (`effectcraft-cli.exe` e `effectcraft.exe`).
- **MCP:** ativo por padrão no Antigravity (`.agents/plugins/motion-studio/mcp_config.json`) e no OpenCode (`opencode.jsonc`) em modo headless confinado (`--automation-read-root` no workspace e `--automation-write-root` em `productions/`), expondo **27 ferramentas MCP**.
- Para conectar ao app desktop GUI aberto (`effectcraft.exe`), substitua `--empty` por `--bridge 9877`.

## 4. Nota de Hardware — WhisperX na GTX 1080 (`sm_61`)
A placa detectada na máquina (`NVIDIA GeForce GTX 1080`, arquitetura Pascal `sm_61`) não é mais suportada pelos binários CUDA do PyTorch `2.8+` (exigido pelo `whisperx 3.8+`). Por isso, `pyproject.toml` fixa o índice `pytorch-cpu`, garantindo funcionamento imediato e estável com `faster-whisper` (`ctranslate2` em `int8`) sem erro `no kernel image is available for execution on the device`.
