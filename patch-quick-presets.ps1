$file = ".\src\Health.jsx"
$text = [System.IO.File]::ReadAllText($file, [System.Text.Encoding]::UTF8)

$anchor = '<button\s+type="button"\s+className="health-button"\s+onClick=\{\(\) => \{'
$idx = [regex]::Match($text, $anchor).Index

if ($idx -lt 0) {
  Write-Host "ERROR: Could not find Fill Reading button in Health.jsx" -ForegroundColor Red
  exit 1
}

$quickChipsLines = @(
  "          <div className=`"voice-quick-presets`">",
  "            {[",
  "              { label: 'Sugar 120', spoken: 'sugar 120' },",
  "              { label: 'Sugar 140', spoken: 'sugar 140' },",
  "              { label: 'Sugar 180', spoken: 'sugar 180' },",
  "              { label: 'BP 120/80', spoken: 'BP 120 over 80' },",
  "            ].map((preset) => (",
  "              <button",
  "                key={preset.label}",
  "                type=`"button`"",
  "                className=`"health-button`"",
  "                onClick={() => {",
  "                  try {",
  "                    const parsed = parseSpokenReading(preset.spoken, readingType)",
  "                    const nextType = parsed.type || readingType",
  "                    const nextVal = parsed.value !== undefined && parsed.value !== null ? String(parsed.value) : ''",
  "                    setReadingType(nextType)",
  "                    setForm((prev) => ({",
  "                      ...prev,",
  "                      ...parsed,",
  "                      value: nextType === 'sugar' ? nextVal : prev.value,",
  "                    }))",
  "                    setSource('voice')",
  "                    setPhotoConfidence(null)",
  "                    setVoicePreview(preset.spoken)",
  "                    setReadingError('')",
  "                  } catch (err) {",
  "                    setReadingError(translate(err.message || 'Could not understand the reading.', language))",
  "                  }",
  "                }}",
  "              >",
  "                {preset.label}",
  "              </button>",
  "            ))}",
  "          </div>",
  "          "
)

$quickChips = $quickChipsLines -join "`n"
$text = $text.Insert($idx, $quickChips)

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($file, $text, $utf8NoBom)
Write-Host "SUCCESS: Added one-tap reading preset buttons for users who cannot type." -ForegroundColor Green
