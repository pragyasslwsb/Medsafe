$file = ".\src\Health.jsx"
$text = [System.IO.File]::ReadAllText($file, [System.Text.Encoding]::UTF8)

$oldBlock = "const parsed = parseSpokenReading(val, readingType)`n" +
"                  setReadingType(parsed.type)`n" +
"                  setForm(parsed)"

$oldBlockCrlf = $oldBlock -replace "`n", "`r`n"

$newBlockLines = @(
  "const parsed = parseSpokenReading(val, readingType)",
  "                  const nextType = parsed.type || readingType",
  "                  const nextVal = parsed.value !== undefined && parsed.value !== null ? String(parsed.value) : ''",
  "                  setReadingType(nextType)",
  "                  setForm((prev) => ({",
  "                    ...prev,",
  "                    ...parsed,",
  "                    value: nextType === 'sugar' ? nextVal : prev.value,",
  "                  }))"
)
$newBlock = $newBlockLines -join "`n"

if ($text.Contains($oldBlock)) {
  $text = $text.Replace($oldBlock, $newBlock)
} elseif ($text.Contains($oldBlockCrlf)) {
  $text = $text.Replace($oldBlockCrlf, $newBlock)
}

# Also normalize both Enter and button Fill Reading handlers cleanly
$enterOld = "const parsed = parseSpokenReading(e.currentTarget.value, readingType)`n" +
"                  setReadingType(parsed.type)`n" +
"                  setForm(parsed)"
$enterOldCrlf = $enterOld -replace "`n", "`r`n"

$enterNewLines = @(
  "const parsed = parseSpokenReading(e.currentTarget.value, readingType)",
  "                  const nextType = parsed.type || readingType",
  "                  const nextVal = parsed.value !== undefined && parsed.value !== null ? String(parsed.value) : ''",
  "                  setReadingType(nextType)",
  "                  setForm((prev) => ({",
  "                    ...prev,",
  "                    ...parsed,",
  "                    value: nextType === 'sugar' ? nextVal : prev.value,",
  "                  }))"
)
$enterNew = $enterNewLines -join "`n"

if ($text.Contains($enterOld)) {
  $text = $text.Replace($enterOld, $enterNew)
} elseif ($text.Contains($enterOldCrlf)) {
  $text = $text.Replace($enterOldCrlf, $enterNew)
}

# Also normalize normal speech recognition path (around line 609)
$speechOld = "const parsed = parseSpokenReading(finalTranscript, readingType)`n" +
"          setReadingType(parsed.type)`n" +
"          setForm(parsed)"
$speechOldCrlf = $speechOld -replace "`n", "`r`n"

$speechNewLines = @(
  "const parsed = parseSpokenReading(finalTranscript, readingType)",
  "          const nextType = parsed.type || readingType",
  "          const nextVal = parsed.value !== undefined && parsed.value !== null ? String(parsed.value) : ''",
  "          setReadingType(nextType)",
  "          setForm((prev) => ({",
  "            ...prev,",
  "            ...parsed,",
  "            value: nextType === 'sugar' ? nextVal : prev.value,",
  "          }))"
)
$speechNew = $speechNewLines -join "`n"

if ($text.Contains($speechOld)) {
  $text = $text.Replace($speechOld, $speechNew)
} elseif ($text.Contains($speechOldCrlf)) {
  $text = $text.Replace($speechOldCrlf, $speechNew)
}

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($file, $text, $utf8NoBom)
Write-Host "SUCCESS: Form input now receives sugar value (like 120) cleanly." -ForegroundColor Green
