Add-Type -AssemblyName System.Drawing

$src = 'C:\Users\HomePC\.gemini\antigravity\brain\535d507a-49fa-45f0-a44b-0cc79d30d8d1\.user_uploaded\media_1795389282387_06e5b01d.jpg'
$destDir = 'c:\Users\HomePC\Documents\rox-tech-community\web-app\public'

$orig = [System.Drawing.Image]::FromFile($src)

# 1. Save high-res PNG copies
$orig.Save("$destDir\techperty-logo.png", [System.Drawing.Imaging.ImageFormat]::Png)
$orig.Save("$destDir\manus-storage\techperty-logo-white_539a04aa.png", [System.Drawing.Imaging.ImageFormat]::Png)
$orig.Save("$destDir\icon.png", [System.Drawing.Imaging.ImageFormat]::Png)

# 2. Create a clean transparent background version
$bmp = New-Object System.Drawing.Bitmap($src)
$transparentBmp = New-Object System.Drawing.Bitmap($bmp.Width, $bmp.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)

for ($y = 0; $y -lt $bmp.Height; $y++) {
    for ($x = 0; $x -lt $bmp.Width; $x++) {
        $c = $bmp.GetPixel($x, $y)
        # Background is pure white (R>245, G>245, B>245)
        if ($c.R -gt 245 -and $c.G -gt 245 -and $c.B -gt 245) {
            $transparentBmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 0, 0, 0))
        } elseif ($c.R -gt 230 -and $c.G -gt 230 -and $c.B -gt 230) {
            # Smooth anti-aliased edge
            $avg = ($c.R + $c.G + $c.B) / 3.0
            $alpha = [int](255 * [Math]::Max(0.0, [Math]::Min(1.0, (245 - $avg) / 15.0)))
            $transparentBmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb($alpha, $c.R, $c.G, $c.B))
        } else {
            $transparentBmp.SetPixel($x, $y, $c)
        }
    }
}

$transparentBmp.Save("$destDir\techperty-logo-transparent.png", [System.Drawing.Imaging.ImageFormat]::Png)

# Also create a 32x32 favicon.ico from the transparent bitmap
$icon32 = New-Object System.Drawing.Bitmap(32, 32)
$g = [System.Drawing.Graphics]::FromImage($icon32)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.DrawImage($transparentBmp, 0, 0, 32, 32)
$g.Dispose()

$hIcon = $icon32.GetHicon()
$icon = [System.Drawing.Icon]::FromHandle($hIcon)
$fs = New-Object System.IO.FileStream("$destDir\favicon.ico", [System.IO.FileMode]::Create)
$icon.Save($fs)
$fs.Close()
$icon.Dispose()
$icon32.Dispose()

$orig.Dispose()
$bmp.Dispose()
$transparentBmp.Dispose()

Write-Host "All logo formats processed and saved successfully!"
