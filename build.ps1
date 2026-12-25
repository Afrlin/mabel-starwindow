param(
    [string]$PythonZip = (Join-Path $PSScriptRoot 'python-3.14.11-embed-amd64.zip'),
    [string]$Out = (Join-Path $PSScriptRoot 'dist')
)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
if (-not [Environment]::Is64BitOperatingSystem) { throw 'Use a Windows x64 build machine.' }
$expected = '52b9775fe08eb7344068fb2ea161482cd78fdccbbe921603271cd60aaaec5964'
if (-not (Test-Path -LiteralPath $PythonZip -PathType Leaf)) {
    throw 'Download the embeddable x64 ZIP from https://www.python.org/ftp/python/3.14.11/python-3.14.11-embed-amd64.zip first.'
}
if ((Get-FileHash -LiteralPath $PythonZip -Algorithm SHA256).Hash -ne $expected) {
    throw 'Python ZIP mismatch. Check the SHA-256 published at python.org.'
}
$Out = [IO.Path]::GetFullPath($Out)
if (Test-Path -LiteralPath $Out) { throw 'Pick a NEW output directory with -Out.' }
$framework = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319'
$compiler = Join-Path $framework 'csc.exe'
if (-not (Test-Path -LiteralPath $compiler -PathType Leaf)) { throw 'The .NET Framework 4.x compiler is required.' }
$app = Join-Path $Out 'Mabel-Starwindow'
$runtime = Join-Path $app 'runtime'
$theme = Join-Path $app 'theme'
$entries = @(
    'engine.py', 'launch.py', 'start.py', 'startup_log.py', 'transport.py', 'winclient.py',
    'verify.py', 'mabel.css', 'mabel.js', 'rig.js', 'art1.png', 'art7.png', 'StarGate.mp4', 'StarGate.png'
)
$docs = @('LICENSE', 'NOTICES.md', 'Check.cmd', 'SkipIntro.cmd', 'Guide.txt')
foreach ($item in ($entries + $docs + @('star.ico', 'MabelStarwindow.cs', 'pack.py'))) {
    if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot $item) -PathType Leaf)) {
        throw "Missing source file: $item"
    }
}
[IO.Directory]::CreateDirectory($theme) | Out-Null
Expand-Archive -LiteralPath $PythonZip -DestinationPath $runtime
foreach ($item in $entries) { Copy-Item -LiteralPath (Join-Path $PSScriptRoot $item) -Destination $theme }
foreach ($item in $docs) { Copy-Item -LiteralPath (Join-Path $PSScriptRoot $item) -Destination $app }
$refs = @(
    'System.dll', 'System.Core.dll', 'System.Xaml.dll', 'System.Drawing.dll', 'System.Windows.Forms.dll',
    'WPF\WindowsBase.dll', 'WPF\PresentationCore.dll', 'WPF\PresentationFramework.dll'
) | ForEach-Object { '/reference:' + (Join-Path $framework $_) }
$target = Join-Path $app 'Mabel.exe'
$icon = Join-Path $PSScriptRoot 'star.ico'
$source = Join-Path $PSScriptRoot 'MabelStarwindow.cs'
& $compiler /nologo /noconfig /codepage:65001 /target:winexe /platform:x64 /optimize+ @refs "/win32icon:$icon" "/out:$target" $source
if ($LASTEXITCODE -ne 0) { throw 'Launcher compilation failed.' }
& (Join-Path $runtime 'python.exe') -I -B -X utf8 (Join-Path $PSScriptRoot 'pack.py') $app
if ($LASTEXITCODE -ne 0) { throw 'Archive validation failed.' }
