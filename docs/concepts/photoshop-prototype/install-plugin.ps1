# Installs the prototype's plugin by hand, for a PC without the Creative Cloud app. Adobe does not document this.
#   install-plugin.ps1            copies it to the plugin folder shared by every user of the PC
#   install-plugin.ps1 -Remove    takes it away
# Windows asks for administrator rights. Photoshop must be closed. Only this plugin's own folder is touched.
# The user's folder (%APPDATA%\Adobe\UXP, with an entry in PS.json) needs no rights, but Photoshop 27.8 refuses it.
param([switch]$Remove, [string]$Target = "$env:CommonProgramFiles\Adobe\UXP\Plugins\External", [switch]$Elevated)
$ErrorActionPreference = 'Stop'
try {
  if (Get-Process Photoshop -ErrorAction SilentlyContinue) { throw 'Close Photoshop first.' }
  $source = Join-Path $PSScriptRoot 'plugin'
  $manifest = Get-Content (Join-Path $source 'manifest.json') -Raw | ConvertFrom-Json
  $folder = Join-Path $Target "$($manifest.id)_$($manifest.version)" # Photoshop expects <id>_<version>

  $admin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
  if (-not $admin -and -not $Elevated -and $Target -like "$env:ProgramFiles*") {
    $again = '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$PSCommandPath`"", '-Elevated'
    if ($Remove) { $again += '-Remove' }
    Start-Process powershell.exe -Verb RunAs -Wait -ArgumentList $again
    if ((Test-Path $folder) -eq [bool]$Remove) { throw 'Nothing changed.' }
  } else {
    if (Test-Path $Target) { Get-ChildItem $Target -Directory -Filter "$($manifest.id)_*" | Remove-Item -Recurse -Force -Confirm:$false }
    if (-not $Remove) {
      $null = New-Item -ItemType Directory -Force $folder
      Copy-Item (Join-Path $source '*') $folder -Recurse
    }
  }
  if ($Remove) { "Removed: $folder" } else { "Installed: $folder" }
} catch {
  Write-Host $_.Exception.Message -ForegroundColor Red
  if ($Elevated) { Start-Sleep 6 } # the administrator window closes by itself
  exit 1
}
