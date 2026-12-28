. "$PSScriptRoot\env.ps1"
Enter-CppEnvironment

Invoke-Tool cmake --preset release
Invoke-Tool cmake --build --preset release
if (-not (Test-Path ui/node_modules)) { Invoke-Tool npm.cmd --prefix ui ci }
Invoke-Tool npm.cmd --prefix ui run build

New-Item -ItemType Directory -Force build/app | Out-Null
Copy-Item build/release/src/tracker/tracker.exe build/app -Force
if (Test-Path build/app/web) { Remove-Item build/app/web -Recurse -Force }
Copy-Item ui/dist build/app/web -Recurse
Write-Output 'Built build\app\tracker.exe'
