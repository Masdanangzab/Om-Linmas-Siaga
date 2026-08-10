@echo off
chcp 65001 >nul
set PORT=8088
title OM LINMAS SIAGA CLOUD
cd /d "%~dp0"
echo ==============================================
echo   OM LINMAS SIAGA CLOUD - Kabupaten Tanah Bumbu
echo ==============================================
echo.
where py >nul 2>nul
if %errorlevel%==0 (
  start "" "http://localhost:%PORT%/cloud.html"
  py -m http.server %PORT%
  goto :eof
)
where python >nul 2>nul
if %errorlevel%==0 (
  start "" "http://localhost:%PORT%/cloud.html"
  python -m http.server %PORT%
  goto :eof
)
echo Python tidak ditemukan.
echo Mode cloud membutuhkan HTTP/HTTPS agar bekerja optimal.
echo Membuka cloud.html secara langsung sebagai fallback.
start "" "%~dp0cloud.html"
pause
