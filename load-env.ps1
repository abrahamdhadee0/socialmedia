# Dot-source from the repo root (or any folder): . .\load-env.ps1
# Exports every KEY=VALUE in the root .env into the current PowerShell session.
$envFile = Join-Path $PSScriptRoot '.env'
Get-Content $envFile | ForEach-Object {
  if ($_ -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$') {
    $v = $Matches[2].Trim('"').Trim("'")
    if ($v -ne '') { Set-Item -Path "Env:$($Matches[1])" -Value $v }
  }
}
Write-Host "Loaded $envFile"
