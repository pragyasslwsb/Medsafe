import React, { useEffect, useRef, useState } from "react";
import PrescriptionAskAi from "./PrescriptionAskAi";

const MAX_UPLOAD_BYTES = 7 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function PrescriptionOcrBox({ onTextChange }) {
  const inputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");

  const [scanning, setScanning] = useState(false);
  const [extractedText, setExtractedText] = useState("");
  const [explanation, setExplanation] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const optimizeImage = (selectedFile) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 1800;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("This browser could not prepare the image. Please try another browser."));
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob((blob) => {
            if (!blob) {
              reject(new Error("This photo could not be compressed. Please try again."));
              return;
            }
            if (blob.size > MAX_UPLOAD_BYTES) {
              reject(new Error("The compressed photo is over 7 MB. Please choose a smaller image."));
              return;
            }
            const compressedReader = new FileReader();
            compressedReader.onload = () => {
              const compressedDataUrl = String(compressedReader.result || "");
              const idx = compressedDataUrl.indexOf(",");
              if (idx >= 0) resolve({ base64: compressedDataUrl.slice(idx + 1), mediaType: "image/jpeg" });
              else reject(new Error("This photo could not be prepared for upload."));
            };
            compressedReader.onerror = () => reject(new Error("This photo could not be prepared for upload."));
            compressedReader.readAsDataURL(blob);
          }, "image/jpeg", 0.82);
        } catch (error) {
          reject(new Error(error?.message || "This photo could not be compressed. Please try again."));
        }
      };
      img.onerror = () => reject(new Error("This photo could not be opened. Please choose another image."));
      img.src = dataUrl;
    };
    reader.onerror = () => reject(new Error("Photo read nahi ho saki."));
    reader.readAsDataURL(selectedFile);
  });

  const formatExplanation = (data, rawFallbackText) => {
    if (!data || typeof data !== "object") {
      return rawFallbackText
        ? "Prescription ka data extract ho gaya hai. Neeche diye gaye Ask AI box mein iske baare mein kuch bhi poochho."
        : "";
    }

    const parts = [];
    if (data.summary) {
      parts.push(`Summary: ${String(data.summary).trim()}`);
    }

    const meta = [];
    if (data.doctorName) meta.push(`Doctor: ${data.doctorName}`);
    if (data.clinicName) meta.push(`Clinic/Hospital: ${data.clinicName}`);
    if (data.date) meta.push(`Date: ${data.date}`);
    if (data.patientName || data.patientAge) {
      meta.push(`Patient: ${[data.patientName, data.patientAge].filter(Boolean).join(", ")}`);
    }
    if (meta.length) {
      parts.push(`Basic Details: ${meta.join(" | ")}`);
    }

    if (Array.isArray(data.medicines) && data.medicines.length > 0) {
      const medLines = data.medicines.map((m, idx) => {
        if (typeof m === "string") return `${idx + 1}. ${m}`;
        const name = m.name || m.medicine || `Medicine ${idx + 1}`;
        const details = [
          m.generic_name && `Generic: ${m.generic_name}`,
          m.dose || m.strength || m.dosage,
          m.frequency && `Frequency: ${m.frequency}`,
          m.timing && `Timing: ${m.timing}`,
          m.duration && `Duration: ${m.duration}`,
          m.instructions && `Instructions: ${m.instructions}`,
          m.hindi && `Hindi: ${m.hindi}`,
        ].filter(Boolean).join(" — ");
        return `${idx + 1}. ${name}${details ? `: ${details}` : ""}`;
      });
      parts.push(`Dawaiyon ki Explanation:\n${medLines.join("\n")}`);
    }

    if (Array.isArray(data.instructions) && data.instructions.length > 0) {
      parts.push(`Zaroori Nirdesh:\n${data.instructions.map((x) => `- ${x}`).join("\n")}`);
    } else if (typeof data.instructions === "string" && data.instructions.trim()) {
      parts.push(`Zaroori Nirdesh: ${data.instructions.trim()}`);
    }

    if (Array.isArray(data.unclear) && data.unclear.length > 0) {
      parts.push(`Jaanch zaroor karein:\n${data.unclear.map((item) => `- ${item}`).join("\n")}`);
    }

    if (parts.length > 0) {
      return parts.join("\n\n");
    }

    return "Prescription ka data extract ho gaya hai! Ab aap iske base par neeche Ask AI mein koi bhi sawaal poochh sakti hain.";
  };

  const runPrescriptionRead = async (selectedFile) => {
    if (!selectedFile) return;
    setError("");
    setScanning(true);
    setExtractedText("");
    setExplanation("");

    try {
      const opt = await optimizeImage(selectedFile);
      const res = await fetch("/api/read-prescription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: opt.base64,
          mediaType: opt.mediaType,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Prescription read karne mein dikkat aayi.");
      }

      const rawText = String(
        data?.rawText ||
        data?.extractedText ||
        data?.text ||
        data?.summary ||
        ""
      ).trim();

      const builtLines = [];
      if (Array.isArray(data?.medicines) && data.medicines.length > 0) {
        for (const [index, m] of data.medicines.entries()) {
          if (typeof m === "string") {
            builtLines.push(m);
          } else {
            builtLines.push(`${index + 1}. ${m.name || m.medicine || "Medicine name unclear"}`);
            if (m.generic_name) builtLines.push(`Generic name: ${m.generic_name}`);
            if (m.dose) builtLines.push(`Dose/strength: ${m.dose}`);
            if (m.frequency) builtLines.push(`Frequency: ${m.frequency}`);
            if (m.timing) builtLines.push(`Timing: ${m.timing}`);
            if (m.duration) builtLines.push(`Duration: ${m.duration}`);
            if (m.instructions) builtLines.push(`Instructions: ${m.instructions}`);
            if (m.hindi) builtLines.push(`Hindi instruction: ${m.hindi}`);
          }
        }
      }
      if (Array.isArray(data?.unclear)) {
        for (const item of data.unclear) {
          if (typeof item === "string" && item.trim()) builtLines.push(`Needs checking: ${item.trim()}`);
        }
      }

      const finalText = rawText || builtLines.join("\n") || "No medicine details could be read clearly. Check the original prescription and try a clearer photo.";
      const finalExplanation = formatExplanation(data, finalText);

      setExtractedText(finalText);
      setExplanation(finalExplanation);
      if (typeof onTextChange === "function") {
        onTextChange(finalText);
      }
    } catch (err) {
      console.error(err);
      setError(err?.message || "Prescription extract karne mein problem aayi. Dubara try karein.");
    } finally {
      setScanning(false);
    }
  };

  const handleFileChange = async (selected) => {
    setError("");
    setCopied(false);
    if (!selected) return;

    if (!ACCEPTED_IMAGE_TYPES.includes(selected.type)) {
      setError("Please JPG, PNG, ya WEBP prescription photo select karein.");
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const url = URL.createObjectURL(selected);
    setFile(selected);
    setPreviewUrl(url);

    await runPrescriptionRead(selected);
  };

  const handleCopy = async () => {
    const contentToCopy = explanation ? `${extractedText}\n\n${explanation}` : extractedText;
    if (!contentToCopy) return;
    try {
      await navigator.clipboard.writeText(contentToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Copy nahi ho paya.");
    }
  };

  const handleReset = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl("");
    setError("");
    setScanning(false);
    setExtractedText("");
    setExplanation("");
    setCopied(false);
    if (inputRef.current) inputRef.current.value = "";
    if (typeof onTextChange === "function") {
      onTextChange("");
    }
  };

  const combinedContextForAi = explanation
    ? `${extractedText}\n\nExplanation:\n${explanation}`
    : extractedText;

  return (
    <div
      style={{
        maxWidth: 860,
        margin: "24px auto",
        padding: 20,
        border: "1px solid #cbd5e1",
        borderRadius: 12,
        background: "#ffffff",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: 20 }}>One-Page Prescription Upload, Explanation & Q&A</h2>
        <button
          type="button"
          onClick={handleReset}
          style={{ padding: "6px 12px", cursor: "pointer", borderRadius: 6, border: "1px solid #cbd5e1" }}
        >
          Reset
        </button>
      </div>

      <p style={{ marginTop: 6, fontSize: 13, color: "#475569" }}>
        Apne prescription ki one-page photo upload karo — pehle data extract hoga aur simple explanation milega, phir neeche usi ke base par kuch bhi poochh sakti ho.
      </p>

      <div style={{ marginTop: 14 }}>
        <input
          ref={inputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          disabled={scanning}
          onChange={(e) => void handleFileChange(e.target.files?.[0])}
        />
      </div>

      {error && (
        <p style={{ color: "#b91c1c", background: "#fef2f2", padding: 10, borderRadius: 8, marginTop: 12 }}>
          {error}
        </p>
      )}

      {scanning && (
        <div style={{ marginTop: 14, padding: 12, background: "#f0fdfa", borderRadius: 8, border: "1px solid #99f6e4" }}>
          <div style={{ fontSize: 13, fontWeight: 600 }}>
            Prescription photo se data extract aur explanation taiyar kiya ja raha hai...
          </div>
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
          gap: 18,
          marginTop: 18,
        }}
      >
        <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 12, background: "#f8fafc" }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>
            Prescription Photo {file ? `(${file.name})` : ""}
          </div>
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Prescription preview"
              style={{ width: "100%", maxHeight: 320, objectFit: "contain", borderRadius: 8, background: "#0f172a" }}
            />
          ) : (
            <div
              style={{
                height: 220,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#64748b",
                fontSize: 13,
                border: "1px dashed #cbd5e1",
                borderRadius: 8,
              }}
            >
              Abhi koi prescription photo select nahi hui
            </div>
          )}

          {file && !scanning && (
            <button
              type="button"
              onClick={() => void runPrescriptionRead(file)}
              style={{
                marginTop: 10,
                padding: "7px 12px",
                cursor: "pointer",
                borderRadius: 6,
                border: "1px solid #0d9488",
                background: "#ffffff",
                color: "#0f766e",
                fontWeight: 600,
                fontSize: 13,
              }}
            >
              Re-Extract & Explain
            </button>
          )}
        </div>

        <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 12, background: "#ffffff" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <label htmlFor="prescription-output" style={{ fontSize: 13, fontWeight: 600 }}>
              Extracted Prescription Data
            </label>
            <button
              type="button"
              onClick={handleCopy}
              disabled={!extractedText && !explanation}
              style={{
                padding: "5px 10px",
                cursor: extractedText || explanation ? "pointer" : "not-allowed",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                fontSize: 12,
              }}
            >
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>

          <textarea
            id="prescription-output"
            rows={10}
            value={extractedText}
            onChange={(e) => {
              setExtractedText(e.target.value);
              if (typeof onTextChange === "function") {
                onTextChange(e.target.value);
              }
            }}
            placeholder="Photo upload karte hi yahan extracted data dikhega..."
            style={{
              width: "100%",
              boxSizing: "border-box",
              padding: 10,
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              fontSize: 13,
              lineHeight: 1.5,
              resize: "vertical",
            }}
          />
        </div>
      </div>

      {explanation && (
        <div
          style={{
            marginTop: 16,
            padding: 14,
            borderRadius: 10,
            border: "1px solid #99f6e4",
            background: "#f0fdfa",
            color: "#0f172a",
            fontSize: 13,
            lineHeight: 1.6,
            whiteSpace: "pre-line",
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 6, color: "#0f766e" }}>
            Prescription Explanation
          </div>
          {explanation}
        </div>
      )}

      <PrescriptionAskAi prescriptionText={combinedContextForAi} />
    </div>
  );
}
