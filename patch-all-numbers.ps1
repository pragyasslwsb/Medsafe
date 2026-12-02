# 1. Allow 1 to 4 digits in healthParsing.js
$parsingFile = ".\src\healthParsing.js"
$parsingText = [System.IO.File]::ReadAllText($parsingFile, [System.Text.Encoding]::UTF8)
$parsingText = $parsingText -replace "\\d\{1,3\}", "\d{1,4}"
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($parsingFile, $parsingText, $utf8NoBom)

# 2. Add 0-9 digit buttons + Backspace + Clear in Health.jsx fallback box
$healthFile = ".\src\Health.jsx"
$healthText = [System.IO.File]::ReadAllText($healthFile, [System.Text.Encoding]::UTF8)

$anchor = '<button\s+type="button"\s+className="health-button"\s+onClick=\{\(\) => \{'
$match = [regex]::Match($healthText, $anchor)

if (-not $match.Success) {
  Write-Host "ERROR: Could not find Fill Reading button in Health.jsx" -ForegroundColor Red
  exit 1
}

$keypadLines = @(
  "          <div className=`"voice-digit-keypad`">",
  "            {['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (",
  "              <button",
  "                key={digit}",
  "                type=`"button`"",
  "                className=`"health-button`"",
  "                onClick={() => {",
  "                  const nextType = 'sugar'",
  "                  setReadingType(nextType)",
  "                  setForm((prev) => {",
  "                    const updatedVal = `${prev.value || ''}${digit}`",
  "                    setVoicePreview(`sugar ${updatedVal}`)",
  "                    return {",
  "                      ...prev,",
  "                      value: updatedVal,",
  "                    }",
  "                  })",
  "                  setSource('voice')",
  "                  setPhotoConfidence(null)",
  "                  setReadingError('')",
  "                }}",
  "              >",
  "                {digit}",
  "              </button>",
  "            ))}",
  "            <button",
  "              type=`"button`"",
  "              className=`"health-button`"",
  "              onClick={() => {",
  "                setForm((prev) => {",
  "                  const trimmed = String(prev.value || '').slice(0, -1)",
  "                  setVoicePreview(trimmed ? `sugar ${trimmed}` : '')",
  "                  return { ...prev, value: trimmed }",
  "                })",
  "                setReadingError('')",
  "              }}",
  "            >",
  "              ⌫",
  "            </button>",
  "            <button",
  "              type=`"button`"",
  "              className=`"health-button`"",
  "              onClick={() => {",
  "                setForm((prev) => ({ ...prev, value: '' }))",
  "                setVoicePreview('')",
  "                setReadingError('')",
  "              }}",
  "            >",
  "              Clear",
  "            </button>",
  "          </div>",
  "          "
)

$keypadBlock = $keypadLines -join "`n"
$healthText = $healthText.Insert($match.Index, $keypadBlock)
[System.IO.File]::WriteAllText($healthFile, $healthText, $utf8NoBom)

Write-Host "SUCCESS: Added 0-9 digit buttons, Backspace/Clear, and 1-4 digit parsing." -ForegroundColor Green
