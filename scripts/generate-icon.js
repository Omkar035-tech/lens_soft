const fs = require('fs')
const path = require('path')

// Minimal valid 512x512 PNG — pure blue square with "FT" text
// This is a base64-encoded real PNG, not a fake rename
const { execSync } = require('child_process')

const buildDir = path.join(__dirname, '..', 'build')
if (!fs.existsSync(buildDir)) fs.mkdirSync(buildDir)

// Use PowerShell to generate a proper PNG via .NET
const ps = `
Add-Type -AssemblyName System.Drawing
$bmp = New-Object System.Drawing.Bitmap(512, 512)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.Clear([System.Drawing.Color]::FromArgb(255, 30, 30, 60))
$font = New-Object System.Drawing.Font("Arial", 160, [System.Drawing.FontStyle]::Bold)
$brush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
$g.DrawString("FT", $font, $brush, 80, 160)
$bmp.Save("${buildDir.replace(/\\/g, '\\\\')}\\\\icon.png", [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose()
$bmp.Dispose()
Write-Host "Icon created successfully"
`

execSync(`powershell -Command "${ps.replace(/\n/g, ' ')}"`, { stdio: 'inherit' })
console.log('✅ build/icon.png created')