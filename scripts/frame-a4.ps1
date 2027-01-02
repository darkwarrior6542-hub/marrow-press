param(
  [Parameter(Mandatory=$true)][string]$SourcePath,
  [Parameter(Mandatory=$true)][string]$DestPath,
  [int]$Width = 840,
  [int]$Height = 1188,
  [int]$BorderPx = 51
)

Add-Type -AssemblyName System.Drawing

$destDir = Split-Path -Parent $DestPath
if (-not (Test-Path $destDir)) {
  New-Item -ItemType Directory -Force -Path $destDir | Out-Null
}

$img = [System.Drawing.Image]::FromFile($SourcePath)
$bmp = New-Object System.Drawing.Bitmap($Width, $Height)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

# Solid matte black 0.5-inch proportional A4 frame (#141413)
$frameBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(20, 20, 19))
$g.FillRectangle($frameBrush, 0, 0, $Width, $Height)

# Subtle warm inner mat background (#FAF8F5)
$innerX = $BorderPx
$innerY = $BorderPx
$innerW = $Width - ($BorderPx * 2)
$innerH = $Height - ($BorderPx * 2)
$matBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(250, 248, 245))
$g.FillRectangle($matBrush, $innerX, $innerY, $innerW, $innerH)

$srcRatio = $img.Width / [double]$img.Height
$dstRatio = $innerW / [double]$innerH

# Cover-crop when reasonably close to portrait A4 so no awkward letterbox bars appear.
# Contain on subtle ivory mat for square/wide images so nothing important is cut off.
if ($srcRatio -ge 0.50 -and $srcRatio -le 0.92) {
  $scale = [Math]::Max($innerW / [double]$img.Width, $innerH / [double]$img.Height)
  $cropW = [int][Math]::Round($innerW / $scale)
  $cropH = [int][Math]::Round($innerH / $scale)
  $srcX = [int][Math]::Round(($img.Width - $cropW) / 2.0)
  $srcY = [int][Math]::Round(($img.Height - $cropH) / 2.0)
  $srcRect = New-Object System.Drawing.Rectangle($srcX, $srcY, $cropW, $cropH)
  $dstRect = New-Object System.Drawing.Rectangle($innerX, $innerY, $innerW, $innerH)
  $g.DrawImage($img, $dstRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
} else {
  $pad = 16
  $fitW = $innerW - ($pad * 2)
  $fitH = $innerH - ($pad * 2)
  $scale = [Math]::Min($fitW / [double]$img.Width, $fitH / [double]$img.Height)
  $drawW = [int][Math]::Round($img.Width * $scale)
  $drawH = [int][Math]::Round($img.Height * $scale)
  $drawX = $innerX + [int][Math]::Round(($innerW - $drawW) / 2.0)
  $drawY = $innerY + [int][Math]::Round(($innerH - $drawH) / 2.0)
  $g.DrawImage($img, $drawX, $drawY, $drawW, $drawH)
}

# Subtle 1px inner bevel line for crisp frame edge
$bevelPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(45, 255, 255, 255), 1)
$g.DrawRectangle($bevelPen, $innerX, $innerY, $innerW - 1, $innerH - 1)

$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$ep = New-Object System.Drawing.Imaging.EncoderParameters(1)
$ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, 85L)
$bmp.Save($DestPath, $codec, $ep)

$bevelPen.Dispose()
$matBrush.Dispose()
$frameBrush.Dispose()
$g.Dispose()
$bmp.Dispose()
$img.Dispose()
