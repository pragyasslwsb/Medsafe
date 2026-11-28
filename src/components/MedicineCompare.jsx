import React, { useEffect, useMemo, useState } from "react";
import "./MedicineCompare.css";

const SYMPTOMS = [
  "All",
  "Fever",
  "Body Ache & Pain",
  "Cold & Allergy",
  "Acidity & Gas"
];

const MEDICINE_OPTIONS = [
  {
    id: "crocin-500",
    name: "Crocin Advance (500 mg)",
    keywords: ["crocin", "paracetamol", "acetaminophen", "500"],
    symptom: "Fever",
    salt: "Paracetamol (500 mg)",
    bestFor: "Mild to moderate fever and simple headache.",
    whenToChoose: "Often considered first for routine fever when stomach is sensitive.",
    caution: "Avoid combining multiple paracetamol products; check daily limit."
  },
  {
    id: "dolo-650",
    name: "Dolo 650 (650 mg)",
    keywords: ["dolo", "650", "paracetamol", "acetaminophen"],
    symptom: "Fever",
    salt: "Paracetamol (650 mg)",
    bestFor: "Fever and body ache where 650 mg strength is advised.",
    whenToChoose: "Higher strength per tablet than 500 mg; follow doctor guidance.",
    caution: "Same active salt as Crocin—do not take both together without advice."
  },
  {
    id: "combiflam",
    name: "Combiflam",
    keywords: ["combiflam", "ibuprofen", "paracetamol", "400", "325"],
    symptom: "Body Ache & Pain",
    salt: "Ibuprofen (400 mg) + Paracetamol (325 mg)",
    bestFor: "Pain with inflammation, muscle/joint ache, or fever.",
    whenToChoose: "Useful when inflammation/pain is prominent and NSAID is suitable.",
    caution: "Take after food; avoid if acidity, ulcer, kidney, or asthma issues exist."
  },
  {
    id: "cetirizine-10",
    name: "Cetirizine 10 mg",
    keywords: ["cetirizine", "allergy", "cold", "10"],
    symptom: "Cold & Allergy",
    salt: "Cetirizine Hydrochloride (10 mg)",
    bestFor: "Sneezing, runny nose, itching, and allergic cold symptoms.",
    whenToChoose: "Targets allergy/cold symptoms—not meant for fever or body pain.",
    caution: "May cause mild drowsiness in some people; be careful while driving."
  },
  {
    id: "pan-40",
    name: "Pan 40 (Pantoprazole 40 mg)",
    keywords: ["pan 40", "pan-40", "pan40", "pantoprazole", "acidity", "gas", "40"],
    symptom: "Acidity & Gas",
    salt: "Pantoprazole (40 mg)",
    bestFor: "Acid reflux, heartburn, and stomach acid irritation.",
    whenToChoose: "Reduces stomach acid as advised by a doctor or pharmacist.",
    caution: "Does not treat fever or allergy; consult doctor for ongoing symptoms."
  }
];

function matchMedicineFromName(fileName) {
  const normalized = (fileName || "").toLowerCase().replace(/[^a-z0-9]+/g, " ");
  if (!normalized.trim()) return null;

  let bestMatch = null;
  let bestScore = 0;

  for (const med of MEDICINE_OPTIONS) {
    let score = 0;
    for (const kw of med.keywords) {
      if (normalized.includes(kw.toLowerCase())) {
        score += kw.length > 4 ? 2 : 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestMatch = med;
    }
  }
  return bestScore > 0 ? bestMatch : null;
}

export default function MedicineCompare() {
  const [selectedSymptom, setSelectedSymptom] = useState("All");
  const [medAId, setMedAId] = useState("crocin-500");
  const [medBId, setMedBId] = useState("dolo-650");

  const [imageA, setImageA] = useState(null);
  const [imageB, setImageB] = useState(null);
  const [previewA, setPreviewA] = useState("");
  const [previewB, setPreviewB] = useState("");
  const [scanNotice, setScanNotice] = useState("");

  useEffect(() => {
    if (!previewA) return undefined;
    return () => URL.revokeObjectURL(previewA);
  }, [previewA]);

  useEffect(() => {
    if (!previewB) return undefined;
    return () => URL.revokeObjectURL(previewB);
  }, [previewB]);

  const visibleOptions = useMemo(() => {
    if (selectedSymptom === "All") return MEDICINE_OPTIONS;
    return MEDICINE_OPTIONS.filter((m) => m.symptom === selectedSymptom);
  }, [selectedSymptom]);

  useEffect(() => {
    if (selectedSymptom === "All") return;
    if (visibleOptions.length === 1) {
      setMedAId(visibleOptions[0].id);
      setMedBId(MEDICINE_OPTIONS.find((m) => m.id !== visibleOptions[0].id)?.id || "dolo-650");
    } else if (visibleOptions.length >= 2) {
      setMedAId(visibleOptions[0].id);
      setMedBId(visibleOptions[1].id);
    }
  }, [selectedSymptom, visibleOptions]);

  const handleImageUpload = (slot, file) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setScanNotice("");

    const matched = matchMedicineFromName(file.name);

    if (slot === "A") {
      setImageA(file);
      setPreviewA(url);
      if (matched) setMedAId(matched.id);
    } else {
      setImageB(file);
      setPreviewB(url);
      if (matched) setMedBId(matched.id);
    }

    if (!matched) {
      setScanNotice(
        "Photo upload ho gayi, par filename se medicine auto-match nahi hui. Neeche dropdown se exact medicine chunein."
      );
    }
  };

  const medA = MEDICINE_OPTIONS.find((m) => m.id === medAId) || MEDICINE_OPTIONS[0];
  const medB = MEDICINE_OPTIONS.find((m) => m.id === medBId) || MEDICINE_OPTIONS[1];
  const sameSalt = medA.salt.toLowerCase() === medB.salt.toLowerCase();

  const suggestionText = useMemo(() => {
    if (sameSalt && medA.id !== medB.id) {
      return `Dono medicines mein same active salt (${medA.salt}) hai. Ek saath na lein; doctor ya pharmacist se poochhein kaunsi strength sahi rahegi.`;
    }
    if (selectedSymptom !== "All") {
      const aFits = medA.symptom === selectedSymptom;
      const bFits = medB.symptom === selectedSymptom;
      if (aFits && !bFits) {
        return `"${selectedSymptom}" ke liye ${medA.name}, ${medB.name} ke muqable zyada fit lagti hai. Lene se pehle doctor/pharmacist se confirm karein.`;
      }
      if (bFits && !aFits) {
        return `"${selectedSymptom}" ke liye ${medB.name}, ${medA.name} ke muqable zyada fit lagti hai. Lene se pehle doctor/pharmacist se confirm karein.`;
      }
    }
    return `${medA.name} (${medA.symptom}) aur ${medB.name} (${medB.symptom}) ki details niche compare karein; final decision doctor ya pharmacist se hi confirm karein.`;
  }, [medA, medB, sameSalt, selectedSymptom]);

  return (
    <section className="panel compare-panel" aria-label="Compare two medicine images">
      <div className="panel-header">
        <span className="eyebrow">TWO-IMAGE MEDICINE COMPARE</span>
        <h2>Compare Two Medicine Photos</h2>
        <p className="muted">
          Do medicine photos upload karein, bimari/symptom chunein, aur side-by-side compare karein. Sirf jaankari ke liye—doctor ya pharmacist se confirm karein.
        </p>
      </div>

      <div className="compare-controls card">
        <div className="symptom-pills" role="group" aria-label="Filter by symptom">
          {SYMPTOMS.map((sym) => {
            const active = selectedSymptom === sym;
            return (
              <button
                key={sym}
                type="button"
                className={active ? "button button-primary button-sm" : "button button-secondary button-sm"}
                onClick={() => setSelectedSymptom(sym)}
              >
                {sym}
              </button>
            );
          })}
        </div>

        <div className="compare-selectors">
          <div className="field">
            <label htmlFor="med-img-a">
              <span>Photo 1 (Medicine A)</span>
            </label>
            <input
              id="med-img-a"
              type="file"
              accept="image/*"
              onChange={(e) => handleImageUpload("A", e.target.files?.[0])}
            />
            {previewA && (
              <img
                src={previewA}
                alt={imageA?.name ? `Uploaded preview for ${imageA.name}` : "Uploaded medicine 1 preview"}
                style={{ width: "100%", maxHeight: "150px", objectFit: "contain", borderRadius: "8px", marginTop: "0.35rem" }}
              />
            )}
            {imageA && <small className="muted">File: {imageA.name}</small>}
          </div>

          <div className="field">
            <label htmlFor="med-img-b">
              <span>Photo 2 (Medicine B)</span>
            </label>
            <input
              id="med-img-b"
              type="file"
              accept="image/*"
              onChange={(e) => handleImageUpload("B", e.target.files?.[0])}
            />
            {previewB && (
              <img
                src={previewB}
                alt={imageB?.name ? `Uploaded preview for ${imageB.name}` : "Uploaded medicine 2 preview"}
                style={{ width: "100%", maxHeight: "150px", objectFit: "contain", borderRadius: "8px", marginTop: "0.35rem" }}
              />
            )}
            {imageB && <small className="muted">File: {imageB.name}</small>}
          </div>
        </div>

        <div className="compare-selectors" style={{ marginTop: "0.85rem" }}>
          <label className="field">
            <span>Selected Medicine 1</span>
            <select value={medAId} onChange={(e) => setMedAId(e.target.value)}>
              {MEDICINE_OPTIONS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} — {m.symptom}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Selected Medicine 2</span>
            <select value={medBId} onChange={(e) => setMedBId(e.target.value)}>
              {MEDICINE_OPTIONS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} — {m.symptom}
                </option>
              ))}
            </select>
          </label>
        </div>

        {scanNotice && (
          <div className="alert-banner" role="status">
            {scanNotice}
          </div>
        )}

        <div className="alert-banner" role="status">
          <strong>Guidance:</strong> {suggestionText}
        </div>
      </div>

      <div className="compare-table-wrap card">
        <table className="compare-table">
          <thead>
            <tr>
              <th>Comparison Point</th>
              <th>{medA.name}</th>
              <th>{medB.name}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Bimari / Symptom</strong></td>
              <td>{medA.symptom}</td>
              <td>{medB.symptom}</td>
            </tr>
            <tr>
              <td><strong>Active Salt</strong></td>
              <td>{medA.salt}</td>
              <td>{medB.salt}</td>
            </tr>
            <tr>
              <td><strong>Kis Kaam Aati Hai</strong></td>
              <td>{medA.bestFor}</td>
              <td>{medB.bestFor}</td>
            </tr>
            <tr>
              <td><strong>Kaunsi Kab Chunein</strong></td>
              <td>{medA.whenToChoose}</td>
              <td>{medB.whenToChoose}</td>
            </tr>
            <tr>
              <td><strong>Savdhani</strong></td>
              <td>{medA.caution}</td>
              <td>{medB.caution}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
