#requires -Version 5.1
param([switch]$NoBrowser)

$ErrorActionPreference = 'Stop'

$frontend = Join-Path $PSScriptRoot 'frontend'
$logs = Join-Path $PSScriptRoot 'target/local-run'
$backendUrl = 'http://127.0.0.1:8080'
$frontendUrl = 'http://127.0.0.1:5173'
$homeUrl = "$frontendUrl/"

Add-Type -AssemblyName System.Net.Http
$http = [System.Net.Http.HttpClient]::new()
$http.Timeout = [TimeSpan]::FromSeconds(2)

function Test-FocusLearnApi([string]$BaseUrl) {
    try {
        $response = $http.GetAsync("$BaseUrl/api/admin/courses").GetAwaiter().GetResult()
        try {
            # The admin endpoint returns this status and cache policy for signed-out requests.
            return $response.StatusCode -eq 401 -and $response.Headers.CacheControl.NoStore
        } finally {
            $response.Dispose()
        }
    } catch {
        return $false
    }
}

function Test-FocusLearnFrontend {
    try {
        $html = $http.GetStringAsync($homeUrl).GetAwaiter().GetResult()
        if ($html -notmatch '<title>FocusLearn \|' -or $html -notmatch '/@vite/client') { return $false }
        $entry = $http.GetAsync("$frontendUrl/src/main.jsx").GetAwaiter().GetResult()
        try {
            return $entry.IsSuccessStatusCode
        } finally {
            $entry.Dispose()
        }
    } catch {
        return $false
    }
}

function Start-AppServer($Name, $Executable, $Arguments, $Directory, [scriptblock]$IsReady) {
    $stdout = Join-Path $logs "$Name.log"
    $stderr = Join-Path $logs "$Name-errors.log"
    Write-Host "Starting $Name..."
    $server = Start-Process -FilePath $Executable -ArgumentList $Arguments -WorkingDirectory $Directory `
        -WindowStyle Hidden -RedirectStandardOutput $stdout -RedirectStandardError $stderr -PassThru
    $deadline = [DateTime]::UtcNow.AddSeconds(90)
    while ([DateTime]::UtcNow -lt $deadline) {
        if (& $IsReady) { return }
        if ($server.HasExited) { break }
        Start-Sleep -Milliseconds 500
    }
    if ($Name -eq 'backend' -and (Select-String -LiteralPath $stdout -Quiet -Pattern 'PSQLException: The connection attempt failed|Unable to obtain connection from database')) {
        throw "FocusLearn could not connect to Supabase. The homepage is available at $homeUrl. See $stdout for the database error."
    }
    throw "$Name did not become ready. See $stdout and $stderr."
}

$startup = [System.Threading.Mutex]::new($false, 'Local\FocusLearn-dev-start')
$locked = $false
try {
    try {
        $locked = $startup.WaitOne(0)
    } catch [System.Threading.AbandonedMutexException] {
        $locked = $true
    }
    if (-not $locked) { throw 'FocusLearn is already starting in another terminal.' }

    $backendReady = Test-FocusLearnApi $backendUrl
    $frontendReady = Test-FocusLearnFrontend
    if (-not $backendReady -and (Get-NetTCPConnection -State Listen -LocalPort 8080 -ErrorAction SilentlyContinue)) {
        throw 'Port 8080 is occupied and the FocusLearn API did not respond.'
    }
    if (-not $frontendReady -and (Get-NetTCPConnection -State Listen -LocalPort 5173 -ErrorAction SilentlyContinue)) {
        throw 'Port 5173 is occupied and the FocusLearn frontend did not load.'
    }

    New-Item -ItemType Directory -Path $logs -Force | Out-Null
    if ($frontendReady) {
        Write-Host 'FocusLearn frontend is already running on port 5173.'
    } else {
        Push-Location -LiteralPath $frontend
        try {
            npm.cmd ls --depth=0 --silent *> $null
            if ($LASTEXITCODE -ne 0) {
                $modulesPath = Join-Path $frontend 'node_modules'
                $modules = Get-Item -LiteralPath $modulesPath -ErrorAction SilentlyContinue
                if ($modules -and ($modules.FullName -ine $modulesPath -or $modules.LinkType)) {
                    throw 'The dependency path does not resolve to the local frontend directory.'
                }
                npm.cmd ci --no-audit --no-fund
                if ($LASTEXITCODE -ne 0) { throw 'Frontend dependency installation failed.' }
            }
        } finally {
            Pop-Location
        }
        $vite = 'node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5173 --strictPort'
        Start-AppServer 'frontend' (Get-Command node.exe).Source $vite $frontend { Test-FocusLearnFrontend }
    }

    Write-Host "FocusLearn homepage: $homeUrl"
    if (-not $NoBrowser) {
        try {
            Start-Process $homeUrl
        } catch {
            Write-Warning 'Open the homepage using the address above.'
        }
    }

    if ($backendReady) {
        Write-Host 'FocusLearn backend is already running on port 8080.'
    } else {
        $runtime = '--server.address=127.0.0.1 --server.port=8080 --server.servlet.session.cookie.secure=false --spring.datasource.hikari.maximum-pool-size=3 --spring.datasource.hikari.minimum-idle=0'
        $maven = '/d /c .\mvnw.cmd -B -ntp "-Dspring-boot.run.arguments=' + $runtime + '" spring-boot:run'
        Start-AppServer 'backend' $env:ComSpec $maven $PSScriptRoot { Test-FocusLearnApi $backendUrl }
    }

    if (-not (Test-FocusLearnApi $frontendUrl)) { throw 'The frontend could not reach the FocusLearn API.' }
} finally {
    if ($locked) { $startup.ReleaseMutex() }
    $startup.Dispose()
    $http.Dispose()
}
