import React, { useEffect, useState } from "react";
import { useLanguage } from "../i18n.js";
import "./MedicineCompare.css";

export default function MedicineCompare() {
  const { t } = useLanguage();

  const [imageA, setImageA] = useState(null);
  const [imageB, setImageB] = useState(null);
  const [previewA, setPreviewA] = useState("");
  const [previewB, setPreviewB] = useState("");
  const [userQuestion, setUserQuestion] = useState("");
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!previewA) return undefined;
    return () => URL.revokeObjectURL(previewA);
  }, [previewA]);

  useEffect(() => {
    if (!previewB) return undefined;
    return () => URL.revokeObjectURL(previewB);
  }, [previewB]);

  const fileToOptimizedBase64 = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 1024;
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
            const idx = dataUrl.indexOf(",");
            resolve({ base64: idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl, mimeType: file.type || "image/jpeg" });
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const outMime = file.type === "image/png" ? "image/png" : "image/jpeg";
          const outUrl = outMime === "image/png" ? canvas.toDataURL("image/png") : canvas.toDataURL("image/jpeg", 0.78);
          const idx = outUrl.indexOf(",");
          resolve({ base64: idx >= 0 ? outUrl.slice(idx + 1) : outUrl, mimeType: outMime });
        } catch {
          const idx = dataUrl.indexOf(",");
          resolve({ base64: idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl, mimeType: file.type || "image/jpeg" });
        }
      };
      img.onerror = () => {
        const idx = dataUrl.indexOf(",");
        resolve({ base64: idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl, mimeType: file.type || "image/jpeg" });
      };
      img.src = dataUrl;
    };
    reader.onerror = () => reject(new Error("Image read nahi ho saki."));
    reader.readAsDataURL(file);
  });

  const runComparison = async (file1, file2, questionOverride) => {
    if (!file1 || !file2) return;
    const q = typeof questionOverride === "string" ? questionOverride.trim() : userQuestion.trim();
    setNotice("");
    setLoading(true);
    try {
      const [optA, optB] = await Promise.all([fileToOptimizedBase64(file1), fileToOptimizedBase64(file2)]);
      const res = await fetch("/api/compare-medicines", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image1: optA.base64,
          mediaType1: optA.mimeType,
          image2: optB.base64,
          mediaType2: optB.mimeType,
          userQuestion: q,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        if (res.status === 404) {
          throw new Error("Backend route (/api/compare-medicines) nahi mila. Kripya server restart karein (`npm run dev:all`).");
        }
        throw new Error(data?.error || "Dono photos ka comparison nahi ho saka.");
      }
      setComparison(data);
    } catch (err) {
      setComparison(null);
      setNotice(err.message || "Comparison mein dikkat aayi.");
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoChange = async (slot, file) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setNotice("Kripya JPEG, PNG ya WebP photo chunein.");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setNotice("Photo 12 MB se badi hai. Chhoti photo chunein.");
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setNotice("");
    setComparison(null);

    if (slot === "A") {
      setImageA(file);
      setPreviewA(previewUrl);
      if (imageB) await runComparison(file, imageB, userQuestion);
    } else {
      setImageB(file);
      setPreviewB(previewUrl);
      if (imageA) await runComparison(imageA, file, userQuestion);
    }
  };

  const handleAskSubmit = async (e) => {
    e.preventDefault();
    if (!imageA || !imageB) {
      setNotice("Pehle Photo 1 aur Photo 2 dono upload karein.");
      return;
    }
    await runComparison(imageA, imageB, userQuestion);
  };

  return (
    <section className="panel compare-panel" aria-label={t("Medicine Photo Compare")}>
      <div className="panel-header">
        <span className="eyebrow">{t("MEDICINE PHOTO COMPARE")}</span>
        <h2>{t("Compare Two Medicine Photos")}</h2>
      </div>

      <div className="card compare-controls">
        <div className="compare-selectors">
          <div className="field">
            <label htmlFor="photo-compare-1">
              <span>Photo 1 (Downloads / Device)</span>
            </label>
            <input
              id="photo-compare-1"
              type="file"
              accept="image/*"
              disabled={loading}
              onChange={(e) => void handlePhotoChange("A", e.target.files?.[0])}
            />
            {previewA && <img src={previewA} alt={imageA?.name || "Photo 1"} />}
          </div>

          <div className="field">
            <label htmlFor="photo-compare-2">
              <span>Photo 2 (Downloads / Device)</span>
            </label>
            <input
              id="photo-compare-2"
              type="file"
              accept="image/*"
              disabled={loading}
              onChange={(e) => void handlePhotoChange("B", e.target.files?.[0])}
            />
            {previewB && <img src={previewB} alt={imageB?.name || "Photo 2"} />}
          </div>
        </div>

        <form onSubmit={handleAskSubmit} className="field" style={{ marginTop: 12 }}>
          <label htmlFor="compare-user-question">
            <span>
              {comparison?.followUpPrompt || "Aapko kya bimari ya symptoms hain? Yahan batayein"}
            </span>
          </label>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input
              id="compare-user-question"
              type="text"
              value={userQuestion}
              disabled={loading}
              placeholder="Ex: Mujhe bukhar, hararat aur halka badan dard hai..."
              onChange={(e) => setUserQuestion(e.target.value)}
              style={{ flex: "1 1 260px" }}
            />
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Compare kar rahe hain..." : "Compare & Batayein"}
            </button>
          </div>
        </form>

        {loading && (
          <div className="alert-banner" role="status">
            Dono photos ka text padh kar dawaiyon ki pehchan aur comparison ban raha hai...
          </div>
        )}
        {notice && (
          <div className="alert-banner" role="status">
            {notice}
          </div>
        )}

        {comparison && (
          <div className="card" style={{ marginTop: 12, padding: 14 }}>
            <p style={{ margin: "6px 0" }}>
              <strong>Photo 1 — Yeh iski dawai hai ({comparison.med1Title}):</strong> {comparison.med1Details}
            </p>
            <p style={{ margin: "6px 0" }}>
              <strong>Photo 2 — Yeh iski dawai hai ({comparison.med2Title}):</strong> {comparison.med2Details}
            </p>
            <p style={{ margin: "8px 0" }}>
              <strong>Aapko kya bimari hai?:</strong> {comparison.followUpPrompt}
            </p>
            {comparison.recommendation && (
              <p style={{ margin: "8px 0 0" }}>
                <strong>Faisla / Salah:</strong> {comparison.recommendation}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
