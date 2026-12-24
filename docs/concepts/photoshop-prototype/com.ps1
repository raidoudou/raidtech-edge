# Second connection of the prototype: drives Photoshop from Windows (COM), with no plugin to install.
# One JSON message per line. In: {"id":1,"key":"size","value":80} or {"key":"state"}. Out: done / state / log.
# Joins a Photoshop that is already open, never starts one. Exits when stdin closes.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false
$stdin = New-Object System.IO.StreamReader ([Console]::OpenStandardInput(), (New-Object System.Text.UTF8Encoding $false))
function Send-Message($m) { [Console]::Out.WriteLine(($m | ConvertTo-Json -Compress -Depth 5)); [Console]::Out.Flush() }

$lib = @'
var s=stringIDToTypeID,NO=DialogModes.NO;
function opts(){var r=new ActionReference();r.putProperty(s('property'),s('currentToolOptions'));r.putEnumerated(s('application'),s('ordinal'),s('targetEnum'));return executeActionGet(r).getObjectValue(s('currentToolOptions'));}
function put(o){var r=new ActionReference(),d=new ActionDescriptor();r.putClass(s(app.currentTool));d.putReference(s('target'),r);d.putObject(s('to'),s('currentToolOptions'),o);executeAction(s('set'),d,NO);}
function brush(k,u,v){var o=opts();if(!o.hasKey(s('brush')))throw new Error('this tool has no brush');var b=o.getObjectValue(s('brush')),c=o.getObjectType(s('brush'));b.putUnitDouble(s(k),s(u),v);o.putObject(s('brush'),c,b);put(o);}
function option(k,v){var o=opts();o.putInteger(s(k),v);put(o);}
function step(n){var d=app.activeDocument,h=d.historyStates;for(var i=0;i<h.length;i++)if(h[i]==d.activeHistoryState){if(i+n>=0&&i+n<h.length)d.activeHistoryState=h[i+n];return;}}
function q(t){return t===null?'null':'"'+encodeURIComponent(t)+'"';}
function unit(o,k){try{return Math.round(o.getUnitDoubleValue(s(k)));}catch(e){return null;}}
function whole(o,k){try{return o.getInteger(s(k));}catch(e){return null;}}
function state(){var o=new ActionDescriptor(),b=o,d=null,l=null;try{o=opts();b=o.getObjectValue(s('brush'));}catch(e){}
if(app.documents.length){d=app.activeDocument;l=d.activeLayer;}
return '{"tool":'+q(app.currentTool)+',"modal":false,"size":'+unit(b,'diameter')+',"hardness":'+unit(b,'hardness')+',"opacity":'+whole(o,'opacity')+',"flow":'+whole(o,'flow')+',"color":'+q(app.foregroundColor.rgb.hexValue)+',"doc":'+q(d?d.name:null)+',"layer":'+(l?'{"name":'+q(l.name)+',"opacity":'+Math.round(l.opacity)+'}':'null')+',"history":'+(d?'{"count":'+d.historyStates.length+',"name":'+q(d.activeHistoryState.name)+'}':'null')+'}';}
'@

# Keys and numbers only: nothing received is ever pasted into the script as text.
function Get-Script([string]$key, $value) {
  if ($key -eq 'color') {
    if ("$value" -notmatch '^[0-9a-fA-F]{6}$') { throw 'bad color' }
    return "var c=new SolidColor();c.rgb.hexValue='$value';app.foregroundColor=c;"
  }
  $n = 0
  if ($null -ne $value) { $n = [int][Math]::Round([double]$value) }
  $percent = [Math]::Min(100, [Math]::Max(0, $n)); $some = [Math]::Max(1, $percent)
  switch ($key) {
    'size' { "brush('diameter','pixelsUnit',$([Math]::Min(5000, [Math]::Max(1, $n))));" }
    'hardness' { "brush('hardness','percentUnit',$percent);" }
    'opacity' { "option('opacity',$some);" }
    'flow' { "option('flow',$some);" }
    'layerOpacity' { "app.activeDocument.activeLayer.opacity=$percent;" }
    'undo' { 'step(-1);' }
    'redo' { 'step(1);' }
    'brushTool' { "app.currentTool='paintbrushTool';" }
    'state' { '' }
    default { throw 'unknown command' }
  }
}

$ps = $null
while ($null -ne ($line = $stdin.ReadLine())) {
  $m = $line | ConvertFrom-Json
  $clock = [Diagnostics.Stopwatch]::StartNew()
  $problem = $null; $state = $null
  try {
    if (-not (Get-Process Photoshop -ErrorAction SilentlyContinue)) { $ps = $null; throw 'Photoshop is closed' }
    if (-not $ps) {
      $ps = New-Object -ComObject Photoshop.Application
      Send-Message @{ t = 'hello'; photoshop = "$($ps.Version)" }
    }
    $state = $ps.DoJavaScript($lib + (Get-Script $m.key $m.value) + 'state()', [Type]::Missing, 3)
  } catch {
    $problem = ($_.Exception.Message -split "`n")[0].Trim()
    if ($_.Exception.HResult -eq -2147023174) { $ps = $null } # RPC server gone: join again next time
  }
  Send-Message @{ t = 'done'; id = $m.id; error = $problem; ms = $clock.Elapsed.TotalMilliseconds; state = $state }
}
