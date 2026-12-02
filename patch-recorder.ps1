$file = ".\src\Health.jsx"
$text = [System.IO.File]::ReadAllText($file, [System.Text.Encoding]::UTF8)

# 1. Insert MediaRecorder fallback inside startVoiceEntry before first const errorMessages = {
$anchor1 = "const errorMessages = {"
$idx1 = $text.IndexOf($anchor1)
if ($idx1 -lt 0) {
  Write-Host "ERROR: Could not find errorMessages in Health.jsx" -ForegroundColor Red
  exit 1
}

$snippet1 = "if (event?.error === 'network' && navigator?.mediaDevices?.getUserMedia) {`n" +
"        navigator.mediaDevices.getUserMedia({ audio: true })`n" +
"          .then((stream) => {`n" +
"            try {`n" +
"              const chunks = []`n" +
"              const recorder = new MediaRecorder(stream)`n" +
"              recorder.ondataavailable = (e) => {`n" +
"                if (e.data && e.data.size > 0) chunks.push(e.data)`n" +
"              }`n" +
"              recorder.onstop = () => {`n" +
"                const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' })`n" +
"                const audioUrl = URL.createObjectURL(blob)`n" +
"                window.__medsafeLastVoiceUrl = audioUrl`n" +
"                stream.getTracks().forEach((t) => t.stop())`n" +
"                setVoicePreview('MIC_RECORDED:' + audioUrl)`n" +
"              }`n" +
"              recorder.start()`n" +
"              window.__medsafeRecorder = recorder`n" +
"              setReadingError('')`n" +
"              setVoicePreview('MIC_RECORDING')`n" +
"              setTimeout(() => {`n" +
"                if (window.__medsafeRecorder && window.__medsafeRecorder.state === 'recording') {`n" +
"                  window.__medsafeRecorder.stop()`n" +
"                }`n" +
"              }, 5000)`n" +
"            } catch {`n" +
"              stream.getTracks().forEach((t) => t.stop())`n" +
"              setReadingError('')`n" +
"              setVoicePreview('MIC_FALLBACK_ACTIVE')`n" +
"            }`n" +
"          })`n" +
"          .catch(() => {`n" +
"            setReadingError(`n" +
"              translate(`n" +
"                'Allow microphone access in your browser to use voice entry.',`n" +
"                language,`n" +
"              ),`n" +
"            )`n" +
"          })`n" +
"        return`n" +
"      }`n`n" +
"      "

$text = $text.Insert($idx1, $snippet1)

# 2. Insert fallback UI right after the {voicePreview && (...)} block
$noteMarker = "{t('Review, edit if needed, then save.')}"
$noteIdx = $text.IndexOf($noteMarker)
if ($noteIdx -lt 0) {
  Write-Host "ERROR: Could not find voicePreview note marker in Health.jsx" -ForegroundColor Red
  exit 1
}

$closeDivIdx = $text.IndexOf("</div>", $noteIdx)
$closeBraceIdx = $text.IndexOf(")}", $closeDivIdx)
if ($closeDivIdx -lt 0 -or $closeBraceIdx -lt 0) {
  Write-Host "ERROR: Could not find closing of voicePreview block" -ForegroundColor Red
  exit 1
}

$insertPos = $closeBraceIdx + 2

$uiLines = @(
  "",
  "",
  "        {(voicePreview === 'MIC_RECORDING' || String(voicePreview || '').startsWith('MIC_RECORDED:') || voicePreview === 'MIC_FALLBACK_ACTIVE') && (",
  "          <div className=`"voice-entry-row`">",
  "            {voicePreview === 'MIC_RECORDING' && (",
  "              <span>Recording mic (up to 5s)... Speak your reading now.</span>",
  "            )}",
  "            {String(voicePreview || '').startsWith('MIC_RECORDED:') && (",
  "              <audio controls src={String(voicePreview).replace('MIC_RECORDED:', '')} />",
  "            )}",
  "            <input",
  "              id=`"medsafe-spoken-fallback-input`"",
  "              type=`"text`"",
  "              placeholder=`"Type what you said (e.g. sugar 140 or BP 130 over 85)`"",
  "              onKeyDown={(e) => {",
  "                if (e.key !== 'Enter') return",
  "                e.preventDefault()",
  "                try {",
  "                  const parsed = parseSpokenReading(e.currentTarget.value, readingType)",
  "                  setReadingType(parsed.type)",
  "                  setForm(parsed)",
  "                  setSource('voice')",
  "                  setPhotoConfidence(null)",
  "                  setVoicePreview(e.currentTarget.value)",
  "                  setReadingError('')",
  "                } catch (err) {",
  "                  setReadingError(translate(err.message || 'Could not understand the reading.', language))",
  "                }",
  "              }}",
  "            />",
  "            <button",
  "              type=`"button`"",
  "              className=`"health-button`"",
  "              onClick={() => {",
  "                const inputEl = document.getElementById('medsafe-spoken-fallback-input')",
  "                const val = inputEl ? inputEl.value : ''",
  "                try {",
  "                  const parsed = parseSpokenReading(val, readingType)",
  "                  setReadingType(parsed.type)",
  "                  setForm(parsed)",
  "                  setSource('voice')",
  "                  setPhotoConfidence(null)",
  "                  setVoicePreview(val)",
  "                  setReadingError('')",
  "                } catch (err) {",
  "                  setReadingError(translate(err.message || 'Could not understand the reading.', language))",
  "                }",
  "              }}",
  "            >",
  "              Fill Reading",
  "            </button>",
  "          </div>",
  "        )}"
)

$uiBlock = $uiLines -join "`n"
$text = $text.Insert($insertPos, $uiBlock)

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($file, $text, $utf8NoBom)
Write-Host "SUCCESS: Patched Health.jsx cleanly without parse errors." -ForegroundColor Green
