Write-Host "=============================================" -ForegroundColor Cyan
Write-Host "      Starting NexusERP AI Services Panel     " -ForegroundColor Cyan
Write-Host "=============================================" -ForegroundColor Cyan

# 1. Start Python AI Service on port 5000
Write-Host "[1/3] Launching FastAPI Python Engine on Port 5000..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd ai_service; .\venv\Scripts\activate; python main.py" -WindowStyle Normal

# 2. Start Node.js Express Backend on port 4000
Write-Host "[2/3] Launching Express Backend Server on Port 4000..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd backend; npm run dev" -WindowStyle Normal

# 3. Start Next.js Frontend on port 3000
Write-Host "[3/3] Launching Next.js Frontend Client on Port 3000..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd frontend; npm run dev" -WindowStyle Normal

Write-Host "---------------------------------------------" -ForegroundColor Magenta
Write-Host "All processes spawned in separate windows!" -ForegroundColor Magenta
Write-Host "- Next.js Client: http://localhost:3000" -ForegroundColor Cyan
Write-Host "- Express API:    http://localhost:4000" -ForegroundColor Cyan
Write-Host "- Python FastAPI: http://localhost:5000" -ForegroundColor Cyan
Write-Host "=============================================" -ForegroundColor Cyan
