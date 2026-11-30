@echo off
cd /d "%~dp0"
if not exist "node_modules\electron" (
  echo Первый запуск: устанавливаю зависимости...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo.
    echo Не удалось установить зависимости. Проверьте, что установлен Node.js 20+.
    pause
    exit /b 1
  )
)
call npm start
