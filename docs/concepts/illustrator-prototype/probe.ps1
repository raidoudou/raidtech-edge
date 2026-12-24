# Read speed against a running Illustrator. Never starts it: GetActiveObject only.
# powershell.exe -File probe.ps1   (Windows PowerShell 5.1: GetActiveObject is .NET Framework)
param([int]$Runs = 30, [int]$Cap = 50)
$ErrorActionPreference = 'Stop'
$ai = [Runtime.InteropServices.Marshal]::GetActiveObject('Illustrator.Application')
function Js($code) { $ai.DoJavaScript($code) }
$read = (Get-Content "$PSScriptRoot\state.jsx" -Raw).Replace('%CAP%', "$Cap")
foreach ($n in 0, 1, 50, 1000) {
  Js "(function(){var d=app.activeDocument;d.selection=null;var a=[];for(var i=0;i<$n;i++)a.push(d.pathItems[i]);if($n)d.selection=a;})()" | Out-Null
  $t = foreach ($i in 1..$Runs) { $w = [Diagnostics.Stopwatch]::StartNew(); $r = Js $read; $w.Elapsed.TotalMilliseconds }
  $s = @($t | Sort-Object)
  'selected {0,5}  median {1,6:n1} ms  p95 {2,6:n1}  max {3,6:n1}' -f $n, $s[[int]($Runs / 2)], $s[[int]($Runs * .95) - 1], $s[-1]
}
$r
