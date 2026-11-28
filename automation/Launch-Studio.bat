@echo off
title Saecar Portfolio Automation Studio
cd /d "%~dp0\.."
bun run automation/gui.ts
pause
