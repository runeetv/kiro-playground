# start.ps1 — Starts the Todo App backend and frontend in separate terminal windows

$root = $PSScriptRoot

Write-Host "Starting Todo App..." -ForegroundColor Cyan

# Start backend
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\backend\TodoApi'; dotnet run" -WindowStyle Normal

# Give the backend a moment to start before launching the frontend
Start-Sleep -Seconds 3

# Start frontend
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\frontend'; npm start" -WindowStyle Normal

Write-Host ""
Write-Host "Backend:  http://localhost:5000" -ForegroundColor Green
Write-Host "Frontend: http://localhost:4200" -ForegroundColor Green
Write-Host ""
Write-Host "Close the opened terminal windows to stop the servers." -ForegroundColor Yellow
