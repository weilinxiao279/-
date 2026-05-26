@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo 检查依赖...
pip install fastapi uvicorn pyjwt -q
pip install sqlalchemy --no-deps -q

echo 启动服务器...
python -m uvicorn server:app --port 3000 --reload
pause
