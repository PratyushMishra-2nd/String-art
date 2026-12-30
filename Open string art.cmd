@echo off
cd /d "%~dp0"
call bun tools/build.ts > nul
bun tools/serve.ts --open
