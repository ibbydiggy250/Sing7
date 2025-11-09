@echo off
cls
echo ============================================
echo   Volume ^& Pitch Editor
echo   Starting Server...
echo ============================================
echo.

cd webapp
echo Opening browser...
start http://localhost:8000
echo.
echo Server running at: http://localhost:8000
echo.
echo Press Ctrl+C to stop
echo.
python -m http.server 8000

