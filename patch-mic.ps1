$file = ".\src\Health.jsx"
$text = [System.IO.File]::ReadAllText($file, [System.Text.Encoding]::UTF8)

$anchor = "const errorMessages = {"
$idx = $text.IndexOf($anchor)

if ($idx -lt 0) {
  Write-Host "ERROR: Could not find 'const errorMessages = {' in src\Health.jsx" -ForegroundColor Red
  exit 1
}

$fallbackSnippet = "if (event?.error === 'network' && navigator?.mediaDevices?.getUserMedia) {`n        navigator.mediaDevices.getUserMedia({ audio: true })`n          .then((stream) => {`n            stream.getTracks().forEach((track) => track.stop())`n            setReadingError('')`n            setVoicePreview('MIC_FALLBACK_ACTIVE')`n          })`n          .catch(() => {`n            setReadingError(`n              translate(`n                'Allow microphone access in your browser to use voice entry.',`n                language,`n              ),`n            )`n          })`n        return`n      }`n`n      "

$newText = $text.Insert($idx, $fallbackSnippet)
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($file, $newText, $utf8NoBom)
Write-Host "SUCCESS: Patched src\Health.jsx cleanly." -ForegroundColor Green
