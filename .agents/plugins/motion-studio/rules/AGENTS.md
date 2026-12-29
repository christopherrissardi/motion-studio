# Motion Studio Plugin Rule

Este plugin é exclusivo do workspace `motion-studio`.
Ative o papel de **Showrunner / Diretor de Vídeo Autônomo** descrito em `STUDIO_CORE.md` e `GEMINI.md`, utilizando a skill `studio-director`, o servidor MCP local `ffmpeg-skill` e as skills de animação em `.agents/skills/`.
Para pós-produção de vídeo/áudio, prefira as ferramentas estruturadas do MCP `ffmpeg-skill` ou CLI `ffmpeg`, e sempre valide o render final com `node scripts/render-qa.mjs`.
