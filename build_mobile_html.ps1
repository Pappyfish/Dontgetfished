$ErrorActionPreference = 'Stop'
$base = Split-Path -Parent $MyInvocation.MyCommand.Path
$utf8 = New-Object System.Text.UTF8Encoding($false)
$html = [IO.File]::ReadAllText((Join-Path $base 'index.html'), $utf8)

$assets = @(
  @{ Tag = '<link rel="stylesheet" href="css/style.css" />'; Path = 'css/style.css'; Open = '<style>'; Close = '</style>' },
  @{ Tag = '<script src="js/data.js"></script>'; Path = 'js/data.js'; Open = '<script>'; Close = '</script>' },
  @{ Tag = '<script src="js/audio.js"></script>'; Path = 'js/audio.js'; Open = '<script>'; Close = '</script>' },
  @{ Tag = '<script src="js/sprites.js"></script>'; Path = 'js/sprites.js'; Open = '<script>'; Close = '</script>' },
  @{ Tag = '<script src="js/game.js"></script>'; Path = 'js/game.js'; Open = '<script>'; Close = '</script>' }
)

foreach ($asset in $assets) {
  if (-not $html.Contains($asset.Tag)) {
    throw "Missing asset tag in index.html: $($asset.Tag)"
  }
  $content = [IO.File]::ReadAllText((Join-Path $base $asset.Path), $utf8)
  $inline = $asset.Open + "`n" + $content + "`n" + $asset.Close
  $html = $html.Replace($asset.Tag, $inline)
}

$out = Join-Path $base 'DontGetFished_Mobile.html'
[IO.File]::WriteAllText($out, $html, $utf8)
Write-Host "Done! Created: $out ($([Math]::Round((Get-Item $out).Length / 1KB, 1)) KB)"
