# Runs each v1 command on a small made-up document, then counts the undos that bring back the exact state before.
$ErrorActionPreference = 'Stop'
$ai = [Runtime.InteropServices.Marshal]::GetActiveObject('Illustrator.Application')
function Js($code) { $ai.DoJavaScript($code) }
Js @"
(function(){var d=app.documents.add(DocumentColorSpace.CMYK,600,400);d.artboards.add([700,400,1000,200]);
var r=[[50,350,120,90],[110,300,80,120],[150,330,140,60]];
for(var i=0;i<3;i++){var p=d.pathItems.rectangle(r[i][1],r[i][0],r[i][2],r[i][3]);var c=new CMYKColor();c.cyan=20+i*30;c.magenta=10;c.yellow=60;c.black=0;p.fillColor=c;p.stroked=true;p.strokeWidth=2;p.name='o'+i;}
app.redraw();return d.name;})()
"@ | Out-Null
$snap = @"
(function(){var d=app.activeDocument,o=['P'+d.pageItems.length+' G'+d.groupItems.length+' C'+d.compoundPathItems.length+' A'+d.artboards.getActiveArtboardIndex()];
for(var i=0;i<d.pageItems.length&&i<20;i++){var p=d.pageItems[i],b=p.geometricBounds,s=p.typename+p.name;for(var k=0;k<4;k++)s+=' '+Math.round(b[k]*100)/100;s+=' o'+p.opacity;
if(p.typename=='PathItem')s+=' w'+p.strokeWidth+' f'+(p.fillColor.typename=='CMYKColor'?Math.round(p.fillColor.cyan):p.fillColor.typename)+' c'+p.clipping;o.push(s);}return o.join('|');})()
"@
$sel = "var d=app.activeDocument,s=d.selection;"
$menu = { param($m) "app.executeMenuCommand('$m')" }
$cmds = [ordered]@{
  'position (translate)' = "$sel for(var i=0;i<s.length;i++)s[i].translate(2.834645,0)"
  'width (resize)'       = "$sel for(var i=0;i<s.length;i++)s[i].resize(110,110)"
  'rotate 15'            = "$sel for(var i=0;i<s.length;i++)s[i].rotate(15)"
  'fill color'           = "$sel var c=new CMYKColor();c.cyan=100;c.magenta=0;c.yellow=0;c.black=0;for(var i=0;i<s.length;i++)s[i].fillColor=c"
  'fill from swatch'     = "$sel var c=d.swatches[d.swatches.length-1].color;for(var i=0;i<s.length;i++)s[i].fillColor=c"
  'stroke width'         = "$sel for(var i=0;i<s.length;i++)s[i].strokeWidth=4"
  'opacity'              = "$sel for(var i=0;i<s.length;i++)s[i].opacity=50"
  'align to selection'   = & $menu 'Align To Selection'
  'align left'           = & $menu 'Horizontal Align Left'
  'align center'         = & $menu 'Horizontal Align Center'
  'align right'          = & $menu 'Horizontal Align Right'
  'align top'            = & $menu 'Vertical Align Top'
  'align middle'         = & $menu 'Vertical Align Center'
  'align bottom'         = & $menu 'Vertical Align Bottom'
  'align artboard+left'  = "app.executeMenuCommand('Align To Artboard');app.executeMenuCommand('Horizontal Align Left');app.executeMenuCommand('Align To Selection')"
  'distribute: Horizontal Distribute Center' = & $menu 'Horizontal Distribute Center'
  'distribute: Vertical Distribute Center'   = & $menu 'Vertical Distribute Center'
  'distribute gap (computed)' = "$sel var a=[];for(var i=0;i<s.length;i++)a.push(s[i]);a.sort(function(x,y){return x.geometricBounds[0]-y.geometricBounds[0]});for(i=1;i<a.length;i++)a[i].translate(a[i-1].geometricBounds[2]+22.68-a[i].geometricBounds[0],0)"
  'unite (PathfinderUnite)' = 'app.pathfinderUnite()'
  'minus front (live+expand)' = "app.executeMenuCommand('group');app.executeMenuCommand('Live Pathfinder Subtract');app.executeMenuCommand('expandStyle')"
  'intersect (live+expand)'   = "app.executeMenuCommand('group');app.executeMenuCommand('Live Pathfinder Intersect');app.executeMenuCommand('expandStyle')"
  'exclude (live+expand)'     = "app.executeMenuCommand('group');app.executeMenuCommand('Live Pathfinder Exclude');app.executeMenuCommand('expandStyle')"
  'to back'              = & $menu 'sendToBack'
  'group'                = & $menu 'group'
  'mask'                 = & $menu 'makeMask'
  'graphic style'        = "$sel for(var i=0;i<s.length;i++)d.graphicStyles[d.graphicStyles.length-1].applyTo(s[i])"
  'jump to artboard'     = "var d=app.activeDocument;d.artboards.setActiveArtboardIndex(d.artboards.getActiveArtboardIndex()?0:1)"
}
foreach ($k in $cmds.Keys) {
  try {
    # "to back" needs a single object, the others all three
    $pick = if ($k -eq 'to back') { "d.selection=[d.pathItems[0]]" } else { "d.selection=[d.pathItems[0],d.pathItems[1],d.pathItems[2]]" }
    Js "(function(){var d=app.activeDocument;d.selection=null;$pick;app.redraw()})()" | Out-Null
    $before = Js $snap
    $w = [Diagnostics.Stopwatch]::StartNew()
    $err = Js "(function(){try{$($cmds[$k]);return ''}catch(e){return 'ERROR '+e}})()"
    $ms = $w.Elapsed.TotalMilliseconds
    $after = Js $snap
    $n = 0; while ($n -lt 8 -and (Js $snap) -ne $before) { $ai.Undo(); $n++ }
    $back = (Js $snap) -eq $before
    '{0,-42} {1,6:n0} ms  changed={2,-5} undos={3} back={4} {5}' -f $k, $ms, ($after -ne $before), $n, $back, $err
    if (-not $back) { "   before $before"; "   now    $(Js $snap)"; break }
  } catch { '{0,-42} FAILED {1}' -f $k, $_.Exception.Message }
}
