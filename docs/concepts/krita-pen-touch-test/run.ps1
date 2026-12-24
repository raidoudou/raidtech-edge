# Builds the test in the temp folder and runs it. -Mode manual (default), auto, split, sweep.
param([ValidateSet("manual", "auto", "split", "sweep")][string]$Mode = "manual", [switch]$SelfTest)
$ErrorActionPreference = "Stop"
$out = Join-Path $env:TEMP "raidtech-pen-touch-test"
New-Item -ItemType Directory -Force $out | Out-Null
Copy-Item "$PSScriptRoot\..\..\..\apps\hub\src\screen\webview2\*.dll", "$PSScriptRoot\page.html" $out -Force
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /platform:x64 /target:winexe "/out:$out\PenTest.exe" "/r:$out\Microsoft.Web.WebView2.Core.dll" "/r:$out\Microsoft.Web.WebView2.WinForms.dll" "$PSScriptRoot\PenTest.cs"
if ($LASTEXITCODE) { throw "build failed" }
if ($Mode -eq "split") { $canvas = Start-Process "$out\PenTest.exe" canvas -PassThru; Start-Sleep 1 }
$arg = @($Mode); if ($SelfTest) { $arg += "selftest" }
Start-Process "$out\PenTest.exe" $arg -Wait
if ($canvas) { $null = $canvas.CloseMainWindow() }
Get-Content "$out\$Mode.tsv" | Where-Object { $_ -match "^SUM" } | Select-Object -Unique
"Details: $out\$Mode.tsv"
