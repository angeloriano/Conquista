@echo off
cd /d "%~dp0"
node scripts\update-from-upstream.mjs --force
pause
