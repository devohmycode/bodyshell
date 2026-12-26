<#
.SYNOPSIS
Makes the app's installer for Windows, target\installer\<app>-<version>-setup.exe:

    powershell -ExecutionPolicy Bypass -File installer\build.ps1

.DESCRIPTION
It needs NSIS 3 (winget install NSIS.NSIS) and a publisher, authors = ["Your name"] in Cargo.toml.

The installer's name, publisher and version are those of the app's executable, as Windows shows them: build.rs writes
them there, from bodyshell.rc and Cargo.toml.

.PARAMETER MakeNsis
The makensis.exe to use, when it is neither on the PATH nor in a usual folder.
#>
# (Plain ASCII: Windows PowerShell reads a script in the PC's own code page.)
#Requires -Version 5.1
param([string] $MakeNsis)

$ErrorActionPreference = 'Stop'
$name = "bodyshell"
$project = Split-Path -Parent $PSScriptRoot

function Stop-Here([string] $Why) {
    Write-Host $Why -ForegroundColor Red
    exit 1
}

if ($MakeNsis) {
    $places = @($MakeNsis)
} else {
    $places = @(
        (Get-Command makensis.exe -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty Source)
        "${env:ProgramFiles(x86)}\NSIS\makensis.exe"
        "$env:ProgramFiles\NSIS\makensis.exe"
        "$env:LOCALAPPDATA\tauri\NSIS\makensis.exe" # (the one that Tauri keeps for itself)
    )
}
$nsis = $places | Where-Object { $_ -and (Test-Path -LiteralPath $_ -PathType Leaf) } | Select-Object -First 1
if (-not $nsis) {
    Stop-Here 'NSIS is missing. Install it with "winget install NSIS.NSIS", or say where it is with -MakeNsis <path of makensis.exe>.'
}

# cargo runs in the project's folder: it reads .cargo\config.toml from where it runs, not from beside Cargo.toml.
$encoding = [Console]::OutputEncoding
Push-Location -LiteralPath $project
try {
    [Console]::OutputEncoding = New-Object Text.UTF8Encoding $false
    $cargo = cargo metadata --no-deps --format-version 1 | ConvertFrom-Json
    $package = $cargo.packages | Where-Object { $_.name -eq $name }
    if (-not $package) { Stop-Here "Cargo.toml has no package named ""$name"": write its name at the top of installer\build.ps1." }
    if (-not $package.authors) {
        Stop-Here 'The app has no publisher. Add  authors = ["Your name"]  under [package] in Cargo.toml: Windows shows the first one.'
    }
    cargo build --release
    if ($LASTEXITCODE -ne 0) { Stop-Here 'cargo could not build the app.' }
} finally {
    [Console]::OutputEncoding = $encoding
    Pop-Location
}
$program = Join-Path $cargo.target_directory "release\$name.exe"

# A new Windows lacks Visual C++'s library: an app that asks for it does not start there.
$text = [Text.Encoding]::GetEncoding(28591).GetString([IO.File]::ReadAllBytes($program))
if ($text -cmatch "`0((?:VCRUNTIME|MSVCP)\d+\w*\.dll)`0") {
    Stop-Here ("The app asks for $($Matches[1]), which a new PC lacks. .cargo\config.toml links that library into the app, " +
        'unless a RUSTFLAGS variable takes the place of its flags: remove the variable, then try again.')
}

$shown = (Get-Item -LiteralPath $program).VersionInfo
$setup = Join-Path $cargo.target_directory "installer\$name-$($shown.ProductVersion)-setup.exe"
# (for NSIS, "$$" is a "$")
$values = [ordered]@{
    PRODUCT      = $shown.ProductName.Replace('$', '$$')
    FILE_NAME    = ($shown.ProductName -replace '[\\/:*?"<>|\s]+', ' ').Trim(' .').Replace('$', '$$')
    KEY          = $name
    PUBLISHER    = $shown.CompanyName.Replace('$', '$$')
    VERSION      = $shown.ProductVersion
    FILE_VERSION = $shown.FileMajorPart, $shown.FileMinorPart, $shown.FileBuildPart, $shown.FilePrivatePart -join '.'
    PROGRAM      = $program
    EXE          = "$name.exe"
    ICON         = Join-Path $project "assets\$name.ico"
    OUTFILE      = $setup
}
$options = foreach ($value in $values.GetEnumerator()) { "/D$($value.Key)=$($value.Value)" }
New-Item -ItemType Directory -Force (Split-Path -Parent $setup) | Out-Null
& $nsis /V2 /WX /INPUTCHARSET UTF8 $options (Join-Path $PSScriptRoot 'setup.nsi')
if ($LASTEXITCODE -ne 0) { Stop-Here 'NSIS could not make the installer.' }
Write-Host ('{0} ({1:N1} MB)' -f $setup, ((Get-Item -LiteralPath $setup).Length / 1MB))
