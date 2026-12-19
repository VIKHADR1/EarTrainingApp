# Restart a prepared Windows checkout with the local PostgreSQL instance.
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
    $postgres = Join-Path $root '.cache\pg18\pgsql\bin\pg_ctl.exe'
    $database = Join-Path $root '.cache\pgdev'
    $secret = Join-Path $root '.cache\dbsecret'
    $jar = 'backend/target/aural-1.0.0.jar'
    foreach ($path in @($postgres, $secret, "$database\PG_VERSION", $jar, 'node_modules/vite/bin/vite.js')) {
        if (!(Test-Path -LiteralPath $path)) { throw 'Local build unavailable. Follow the clean checkout instructions in README.md.' }
    }
    & $postgres status -D $database *> $null
    if ($LASTEXITCODE -ne 0) {
        & $postgres start -D $database -l .cache/db.log -o '-p 55432 -h 127.0.0.1'
        if ($LASTEXITCODE -ne 0) { throw 'PostgreSQL failed to start. Check .cache/db.log.' }
    }
    function Test-AuralEndpoint([string]$url) {
        try { return (Invoke-RestMethod -Uri $url -TimeoutSec 2).status -eq 'ok' }
        catch { return $false }
    }
    $api = 'http://127.0.0.1:8080/api/v1/health'
    if (!(Test-AuralEndpoint $api)) {
        $java = Join-Path (Split-Path -Parent (Get-Command javac.exe).Source) 'java.exe'
        $previous = @($env:DATABASE_URL, $env:DATABASE_USER, $env:DATABASE_PASSWORD, $env:COOKIE_SECURE)
        try {
            $env:DATABASE_URL = 'jdbc:postgresql://127.0.0.1:55432/aural'
            $env:DATABASE_USER = 'aural'
            $env:DATABASE_PASSWORD = (Get-Content -Raw -LiteralPath $secret).Trim()
            $env:COOKIE_SECURE = 'false'
            $service = Start-Process -WindowStyle Hidden -FilePath $java -WorkingDirectory $root -ArgumentList '-jar', $jar, '--server.address=127.0.0.1' -PassThru -RedirectStandardOutput .cache/api.log -RedirectStandardError .cache/api-error.log
        } finally {
            $env:DATABASE_URL, $env:DATABASE_USER, $env:DATABASE_PASSWORD, $env:COOKIE_SECURE = $previous
        }
        for ($i=0; $i -lt 50 -and !$service.HasExited; $i++) {
            if (Test-AuralEndpoint $api) { break }
            Start-Sleep -Seconds 1
        }
        if (!(Test-AuralEndpoint $api)) { throw 'Check .cache/api.log and .cache/api-error.log.' }
    }
    $preview = 'http://127.0.0.1:8443'
    if (!(Test-AuralEndpoint "$preview/api/v1/health")) {
        $ui = Start-Process -WindowStyle Hidden -FilePath (Get-Command node.exe).Source -WorkingDirectory $root -ArgumentList 'node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','8443' -PassThru -RedirectStandardOutput .cache/web.log -RedirectStandardError .cache/web-error.log
        for ($i=0; $i -lt 15 -and !$ui.HasExited; $i++) {
            if (Test-AuralEndpoint "$preview/api/v1/health") { break }
            Start-Sleep -Seconds 1
        }
    }
    if (!(Test-AuralEndpoint "$preview/api/v1/health")) { throw 'Check .cache/web.log and .cache/web-error.log.' }
    Write-Output "Aural is ready at $preview"
} finally {
    Pop-Location
}
