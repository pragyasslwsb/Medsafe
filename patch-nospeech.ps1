$file = ".\src\Health.jsx"
$text = [System.IO.File]::ReadAllText($file, [System.Text.Encoding]::UTF8)

$target = "      } else {`n        setReadingError(`n          translate(`n            'No speech was recognized. Please try again or type the reading.',`n            language,`n          ),`n        )`n      }"

if (-not $text.Contains($target)) {
  # Fallback for CRLF line endings
  $target = $target -replace "`n", "`r`n"
}

if (-not $text.Contains($target)) {
  Write-Host "ERROR: Could not find 'No speech was recognized' else block in Health.jsx" -ForegroundColor Red
  exit 1
}

$replacementLines = @(
  "      } else if (navigator?.mediaDevices?.getUserMedia) {",
  "        navigator.mediaDevices.getUserMedia({ audio: true })",
  "          .then((stream) => {",
  "            try {",
  "              const chunks = []",
  "              const recorder = new MediaRecorder(stream)",
  "              recorder.ondataavailable = (e) => {",
  "                if (e.data && e.data.size > 0) chunks.push(e.data)",
  "              }",
  "              recorder.onstop = () => {",
  "                const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' })",
  "                const audioUrl = URL.createObjectURL(blob)",
  "                window.__medsafeLastVoiceUrl = audioUrl",
  "                stream.getTracks().forEach((t) => t.stop())",
  "                setVoicePreview('MIC_RECORDED:' + audioUrl)",
  "              }",
  "              recorder.start()",
  "              window.__medsafeRecorder = recorder",
  "              setReadingError('')",
  "              setVoicePreview('MIC_RECORDING')",
  "              setTimeout(() => {",
  "                if (window.__medsafeRecorder && window.__medsafeRecorder.state === 'recording') {",
  "                  window.__medsafeRecorder.stop()",
  "                }",
  "              }, 5000)",
  "            } catch {",
  "              stream.getTracks().forEach((t) => t.stop())",
  "              setReadingError('')",
  "              setVoicePreview('MIC_FALLBACK_ACTIVE')",
  "            }",
  "          })",
  "          .catch(() => {",
  "            setReadingError(",
  "              translate(",
  "                'No speech was recognized. Please try again or type the reading.',",
  "                language,",
  "              ),",
  "            )",
  "          })",
  "      } else {",
  "        setReadingError(",
  "          translate(",
  "            'No speech was recognized. Please try again or type the reading.',",
  "            language,",
  "          ),",
  "        )",
  "      }"
)

$replacement = $replacementLines -join "`n"
$text = $text.Replace($target, $replacement)

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($file, $text, $utf8NoBom)
Write-Host "SUCCESS: Added MediaRecorder fallback when speech is not recognized." -ForegroundColor Green
