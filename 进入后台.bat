@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

if exist "%~dp0.venv\Scripts\python.exe" (
  start "Hanpi Live Queue Copy" cmd /k ""%~dp0.venv\Scripts\python.exe" app.py"
) else (
  start "Hanpi Live Queue Copy" cmd /k python app.py
)

ping -n 3 127.0.0.1 >nul

powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; try { $c = Get-Content -Raw -Encoding UTF8 'config.json' | ConvertFrom-Json } catch { Write-Host '[ERROR] Failed to read config.json'; exit 1 }; $h = if ($c.host -in @('0.0.0.0','::','')) { '127.0.0.1' } else { $c.host }; $u = 'http://' + $h + ':' + $c.port + '/admin?token=' + [uri]::EscapeDataString([string]$c.admin_token); Write-Host ''; Write-Host 'Admin URL:'; Write-Host $u; if ('%~1' -ne '--no-open') { Start-Process $u }"
set "RC=%ERRORLEVEL%"

if not defined NO_PAUSE (
  echo %cmdcmdline% | find /i "%~nx0" >nul
  if not errorlevel 1 pause
)
exit /b %RC%
