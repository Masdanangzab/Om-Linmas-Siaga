@echo off
chcp 65001 >nul
set PORT=8088
title OM LINMAS SIAGA
cd /d "%~dp0"
echo ==============================================
echo   OM LINMAS SIAGA - Kabupaten Tanah Bumbu
echo ==============================================
echo.
where py >nul 2>nul
if %errorlevel%==0 (
  start "" "http://localhost:%PORT%/index.html"
  py -m http.server %PORT%
  goto :eof
)
where python >nul 2>nul
if %errorlevel%==0 (
  start "" "http://localhost:%PORT%/index.html"
  python -m http.server %PORT%
  goto :eof
)
echo Python tidak ditemukan. Membuka index.html secara langsung.
start "" "%~dp0index.html"
pause
