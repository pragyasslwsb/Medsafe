import React, { useEffect, useRef, useState } from "react";
import Tesseract from "tesseract.js";
import {
  Upload,
  FileImage,
  ScanLine,
  Copy,
  Check,
  RotateCcw,
  AlertCircle,
  Sparkles,
  FileText,
} from "lucide-react";

const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_SIZE_MB = 8;

function extractSummaryItems(rawText) {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const labValues = [];
  const medicines = [];
  const dates = [];

  const labRegex =
    /\b(hb|haemoglobin|hemoglobin|wbc|rbc|platelet|platelets|tsh|glucose|sugar|hba1c|cholesterol|creatinine|bilirubin|alt|ast)\b.*?\b(\d+(?:\.\d+)?)\s*(g\/dl|mg\/dl|iu\/l|%|\/ul|cells\/ul)?/i;
  const medRegex =
    /\b(tab\.?|cap\.?|syp\.?|inj\.?|paracetamol|ibuprofen|azithromycin|amoxicillin|cetirizine|pantoprazole|metformin|dolo)\b.*$/i;
  const dateRegex =
    /\b(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{2,4})\b/i;

  for (const line of lines) {
    const labMatch = line.match(labRegex);
    if (labMatch && labValues.length < 8) {
      labValues.push({
        label: labMatch[1].toUpperCase(),
        value: `${labMatch[2]}${labMatch[3] ? ` ${labMatch[3]}` : ""}`,
        source: line,
      });
    }

    const medMatch = line.match(medRegex);
    if (medMatch && medicines.length < 8) {
      medicines.push(line);
    }

    const dateMatch = line.match(dateRegex);
    if (dateMatch && dates.length < 5) {
      dates.push(dateMatch[1]);
    }
  }

  return { labValues, medicines, dates };
}

export default function MedSafeOcrExtractor({ onExtractedText }) {
  const fileInputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const [isScanning, setIsScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("");

  const [extractedText, setExtractedText] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleSelectedFile = (selectedFile) => {
    setErrorMsg("");
    setCopied(false);

    if (!selectedFile) return;

    if (!ACCEPTED_TYPES.includes(selectedFile.type)) {
      setErrorMsg("Sirf PNG, JPG, ya WEBP image upload karein.");
      return;
    }

    const sizeInMb = selectedFile.size / (1024 * 1024);
    if (sizeInMb > MAX_SIZE_MB) {
      setErrorMsg(`File size ${MAX_SIZE_MB}MB se kam hona chahiye.`);
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setFile(selectedFile);
    setPreviewUrl(objectUrl);
    setExtractedText("");
    setProgress(0);
    setStatusText("");
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    handleSelectedFile(droppedFile);
  };

  const handleExtractText = async () => {
    if (!file || !previewUrl) {
      setErrorMsg("Pehle ek prescription ya lab report ki photo select karein.");
      return;
    }

    setErrorMsg("");
    setIsScanning(true);
    setProgress(5);
    setStatusText("OCR engine start ho raha hai...");

    try {
      const result = await Tesseract.recognize(previewUrl, "eng", {
        logger: (m) => {
          if (m.status === "recognizing text" && typeof m.progress === "number") {
            const pct = Math.min(100, Math.round(m.progress * 100));
            setProgress(pct);
            setStatusText(`Text scan ho raha hai... ${pct}%`);
          } else if (m.status) {
            setStatusText(`Processing: ${m.status}`);
          }
        },
      });

      const cleaned = (result?.data?.text || "")
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim();

      setExtractedText(cleaned);
      setProgress(100);
      setStatusText("Extraction complete!");

      if (typeof onExtractedText === "function") {
        onExtractedText(cleaned);
      }
    } catch (err) {
      console.error("OCR error:", err);
      setErrorMsg(
        "Photo se text extract nahi ho paya. Error: " + (err?.message || String(err))
      );
      setStatusText("");
    } finally {
      setIsScanning(false);
    }
  };

  const handleCopy = async () => {
    if (!extractedText) return;
    try {
      await navigator.clipboard.writeText(extractedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMsg("Clipboard copy fail ho gaya.");
    }
  };

  const handleReset = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setFile(null);
    setPreviewUrl("");
    setErrorMsg("");
    setIsScanning(false);
    setProgress(0);
    setStatusText("");
    setExtractedText("");
    setCopied(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const summary = extractSummaryItems(extractedText);

  return (
    <section className="mx-auto max-w-5xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <ScanLine className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Prescription & Lab Report OCR Extractor
            </h2>
            <p className="text-xs text-slate-500">
              Photo upload karein aur medicine, lab values ya dates ka text nikaalein
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReset}
          disabled={!file && !extractedText && !isScanning}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      {errorMsg && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition ${
              isDragging
                ? "border-teal-500 bg-teal-50/60"
                : "border-slate-300 bg-slate-50/60 hover:border-teal-400 hover:bg-slate-50"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
              onChange={(e) => handleSelectedFile(e.target.files?.[0])}
              className="hidden"
            />

            <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-teal-100 text-teal-700">
              <Upload className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-slate-800">
              Photo yahan drag & drop karein ya{" "}
              <span className="text-teal-700 underline">browse karein</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              PNG, JPG, WEBP • Max {MAX_SIZE_MB}MB
            </p>
          </div>

          {previewUrl && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-300">
                <span className="flex items-center gap-1.5 truncate">
                  <FileImage className="h-3.5 w-3.5 text-teal-400" />
                  {file?.name}
                </span>
                <span className="shrink-0 text-slate-400">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB
                </span>
              </div>
              <img
                src={previewUrl}
                alt="Uploaded medical report preview"
                className="max-h-72 w-full object-contain p-2"
              />
            </div>
          )}

          {isScanning && (
            <div className="space-y-1.5 rounded-xl border border-teal-100 bg-teal-50/50 p-3">
              <div className="flex items-center justify-between text-xs font-medium text-teal-900">
                <span>{statusText || "Scanning..."}</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-teal-100">
                <div
                  className="h-full rounded-full bg-teal-600 transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleExtractText}
            disabled={!file || isScanning}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            <ScanLine className="h-4 w-4" />
            {isScanning ? "Extracting Text..." : "Extract Text from Photo"}
          </button>
        </div>

        <div className="flex flex-col space-y-4">
          <div className="flex items-center justify-between">
            <label
              htmlFor="medsafe-ocr-output"
              className="flex items-center gap-1.5 text-sm font-medium text-slate-800"
            >
              <FileText className="h-4 w-4 text-slate-500" />
              Extracted Text (Editable)
            </label>

            <button
              type="button"
              onClick={handleCopy}
              disabled={!extractedText}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Text
                </>
              )}
            </button>
          </div>

          <textarea
            id="medsafe-ocr-output"
            rows={10}
            value={extractedText}
            onChange={(e) => {
              setExtractedText(e.target.value);
              if (typeof onExtractedText === "function") {
                onExtractedText(e.target.value);
              }
            }}
            placeholder="Yahan extracted text aayega. Agar koi letter galat scan ho to yahin edit kar sakte hain..."
            className="w-full rounded-xl border border-slate-300 bg-slate-50/50 p-3 text-sm leading-relaxed text-slate-800 focus:border-teal-500 focus:bg-white focus:outline-none"
          />

          {(summary.labValues.length > 0 ||
            summary.medicines.length > 0 ||
            summary.dates.length > 0) && (
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                Quick Detected Items
              </div>

              {summary.labValues.length > 0 && (
                <div>
                  <p className="mb-1 text-xs font-medium text-slate-700">
                    Lab Values:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {summary.labValues.map((item, idx) => (
                      <span
                        key={`${item.label}-${idx}`}
                        className="rounded-md bg-teal-100/80 px-2 py-0.5 text-xs font-medium text-teal-900"
                      >
                        {item.label}: {item.value}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {summary.medicines.length > 0 && (
                <div>
                  <p className="mb-1 text-xs font-medium text-slate-700">
                    Possible Medicines:
                  </p>
                  <ul className="list-disc space-y-0.5 pl-4 text-xs text-slate-600">
                    {summary.medicines.map((med, idx) => (
                      <li key={`med-${idx}`}>{med}</li>
                    ))}
                  </ul>
                </div>
              )}

              {summary.dates.length > 0 && (
                <div>
                  <p className="mb-1 text-xs font-medium text-slate-700">
                    Dates:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {summary.dates.map((dt, idx) => (
                      <span
                        key={`dt-${idx}`}
                        className="rounded-md bg-slate-200/80 px-2 py-0.5 text-xs text-slate-800"
                      >
                        {dt}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
