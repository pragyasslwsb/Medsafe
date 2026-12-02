$file = ".\src\Health.jsx"
$text = [System.IO.File]::ReadAllText($file, [System.Text.Encoding]::UTF8)

$anchor = "{speechRecognitionSupported ? ("
$idx = $text.IndexOf($anchor)

if ($idx -lt 0) {
  Write-Host "ERROR: Could not find speechRecognitionSupported block in src\Health.jsx" -ForegroundColor Red
  exit 1
}

$uiBox = "{voicePreview === 'MIC_FALLBACK_ACTIVE' && (`n          <div className=`"voice-entry-row`">`n            <input`n              type=`"text`"`n              placeholder=`"Bol kar kya aaya? e.g. sugar 140 or BP 130 over 85`"`n              onKeyDown={(e) => {`n                if (e.key === 'Enter') {`n                  e.preventDefault()`n                  try {`n                    const parsed = parseSpokenReading(e.currentTarget.value, readingType)`n                    setReadingType(parsed.type)`n                    setForm(parsed)`n                    setSource('voice')`n                    setPhotoConfidence(null)`n                    setVoicePreview(e.currentTarget.value)`n                    setReadingError('')`n                  } catch (err) {`n                    setReadingError(translate(err.message || 'Could not understand the reading.', language))`n                  }`n                }`n              }`n            />`n          </div>`n        )}`n`n        "

$newText = $text.Insert($idx, $uiBox)
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($file, $newText, $utf8NoBom)
Write-Host "SUCCESS: Added spoken reading input box to src\Health.jsx" -ForegroundColor Green
