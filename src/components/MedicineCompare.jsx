import React, { useEffect, useMemo, useState } from "react";
import { useLanguage } from "../i18n.js";
import "./MedicineCompare.css";

const SYMPTOMS = [
  { id: "All", en: "All", hi: "सभी" },
  { id: "Fever", en: "Fever", hi: "बुखार" },
  { id: "Body Ache & Pain", en: "Body Ache & Pain", hi: "शरीर दर्द और पीड़ा" },
  { id: "Cold & Allergy", en: "Cold & Allergy", hi: "सर्दी और एलर्जी" },
  { id: "Acidity & Gas", en: "Acidity & Gas", hi: "एसिडिटी और गैस" }
];

const MEDICINE_OPTIONS = [
  {
    id: "crocin-500",
    name: { en: "Crocin Advance (500 mg)", hi: "क्रोसिन एडवांस (500 mg)" },
    keywords: ["crocin", "paracetamol", "acetaminophen", "500"],
    symptom: { en: "Fever", hi: "बुखार" },
    symptomKey: "Fever",
    salt: { en: "Paracetamol (500 mg)", hi: "पैरासिटामोल (500 mg)" },
    bestFor: {
      en: "Mild to moderate fever and simple headache.",
      hi: "हल्के से मध्यम बुखार और सामान्य सिरदर्द में उपयोगी।"
    },
    whenToChoose: {
      en: "Often considered first for routine fever when stomach is sensitive.",
      hi: "सामान्य बुखार में अक्सर पहले विकल्प के रूप में देखी जाती है, खासकर जब पेट संवेदनशील हो।"
    },
    caution: {
      en: "Avoid combining multiple paracetamol products; check daily dose limit.",
      hi: "पैरासिटामोल वाली एक से अधिक दवाएं साथ न लें; दैनिक खुराक की सीमा जांचें।"
    }
  },
  {
    id: "dolo-650",
    name: { en: "Dolo 650 (650 mg)", hi: "डोलो 650 (650 mg)" },
    keywords: ["dolo", "650", "paracetamol", "acetaminophen"],
    symptom: { en: "Fever", hi: "बुखार" },
    symptomKey: "Fever",
    salt: { en: "Paracetamol (650 mg)", hi: "पैरासिटामोल (650 mg)" },
    bestFor: {
      en: "Fever and body ache where 650 mg strength is advised.",
      hi: "बुखार और शरीर दर्द में, जहाँ 650 mg क्षमता की सलाह दी गई हो।"
    },
    whenToChoose: {
      en: "Higher strength per tablet than 500 mg; follow doctor guidance.",
      hi: "500 mg की तुलना में प्रति गोली अधिक क्षमता; डॉक्टर की सलाह अनुसार लें।"
    },
    caution: {
      en: "Same active salt as Crocin—do not take both together without advice.",
      hi: "क्रोसिन जैसा ही मुख्य साल्ट है—बिना सलाह दोनों को एक साथ न लें।"
    }
  },
  {
    id: "combiflam",
    name: { en: "Combiflam", hi: "कॉम्बिफ्लेम" },
    keywords: ["combiflam", "ibuprofen", "paracetamol", "400", "325"],
    symptom: { en: "Body Ache & Pain", hi: "शरीर दर्द और पीड़ा" },
    symptomKey: "Body Ache & Pain",
    salt: {
      en: "Ibuprofen (400 mg) + Paracetamol (325 mg)",
      hi: "आइबुप्रोफेन (400 mg) + पैरासिटामोल (325 mg)"
    },
    bestFor: {
      en: "Pain with inflammation, muscle or joint ache, or fever.",
      hi: "सूजन के साथ दर्द, मांसपेशियों या जोड़ों के दर्द या बुखार में।"
    },
    whenToChoose: {
      en: "Useful when inflammation or pain is prominent and NSAID is suitable.",
      hi: "तब उपयोगी जब सूजन या दर्द अधिक हो और यह संयोजन उपयुक्त हो।"
    },
    caution: {
      en: "Take after food; avoid if acidity, ulcer, kidney, or asthma issues exist.",
      hi: "खाने के बाद लें; एसिडिटी, अल्सर, किडनी या अस्थमा की समस्या हो तो सावधानी रखें।"
    }
  },
  {
    id: "cetirizine-10",
    name: { en: "Cetirizine 10 mg", hi: "सिटिरिज़िन 10 mg" },
    keywords: ["cetirizine", "allergy", "cold", "10"],
    symptom: { en: "Cold & Allergy", hi: "सर्दी और एलर्जी" },
    symptomKey: "Cold & Allergy",
    salt: {
      en: "Cetirizine Hydrochloride (10 mg)",
      hi: "सिटिरिज़िन हाइड्रोक्लोराइड (10 mg)"
    },
    bestFor: {
      en: "Sneezing, runny nose, itching, and allergic cold symptoms.",
      hi: "छींक, बहती नाक, खुजली और एलर्जी से जुड़े जुकाम के लक्षणों में।"
    },
    whenToChoose: {
      en: "Targets allergy or cold symptoms—not meant for fever or body pain.",
      hi: "एलर्जी या जुकाम के लक्षणों के लिए; बुखार या शरीर दर्द के लिए नहीं।"
    },
    caution: {
      en: "May cause mild drowsiness in some people; be careful while driving.",
      hi: "कुछ लोगों में हल्की नींद या सुस्ती आ सकती है; वाहन चलाते समय ध्यान रखें।"
    }
  },
  {
    id: "pan-40",
    name: { en: "Pan 40 (Pantoprazole 40 mg)", hi: "पैन 40 (पैंटोप्राज़ोल 40 mg)" },
    keywords: ["pan 40", "pan-40", "pan40", "pantoprazole", "acidity", "gas", "40"],
    symptom: { en: "Acidity & Gas", hi: "एसिडिटी और गैस" },
    symptomKey: "Acidity & Gas",
    salt: { en: "Pantoprazole (40 mg)", hi: "पैंटोप्राज़ोल (40 mg)" },
    bestFor: {
      en: "Acid reflux, heartburn, and stomach acid irritation.",
      hi: "एसिड रिफ्लक्स, सीने में जलन और पेट में एसिड की जलन में।"
    },
    whenToChoose: {
      en: "Reduces stomach acid as advised by a doctor or pharmacist.",
      hi: "डॉक्टर या फार्मासिस्ट की सलाह के अनुसार पेट का एसिड कम करने में।"
    },
    caution: {
      en: "Does not treat fever or allergy; consult doctor for ongoing symptoms.",
      hi: "बुखार या एलर्जी का इलाज नहीं है; लगातार लक्षण रहने पर डॉक्टर से दिखाएं।"
    }
  }
];

const UI_TEXT = {
  en: {
    eyebrow: "TWO-IMAGE MEDICINE COMPARE",
    heading: "Compare Two Medicine Photos",
    subtitle:
      "Upload two medicine photos, select a symptom, and compare details side by side. Decision-support only—confirm with a doctor or pharmacist before taking any medicine.",
    symptomGroupLabel: "Filter by symptom",
    photo1: "Photo 1 (Medicine A)",
    photo2: "Photo 2 (Medicine B)",
    select1: "Selected Medicine 1",
    select2: "Selected Medicine 2",
    fileLabel: "Uploaded file",
    unmatchedNotice:
      "Photo uploaded, but no known medicine matched the filename. Please choose the exact medicines from the dropdowns below.",
    guidancePrefix: "Guidance:",
    colPoint: "Comparison Point",
    rowSymptom: "Symptom / Condition",
    rowSalt: "Active Salt",
    rowBestFor: "Best For",
    rowWhenToChoose: "When It Fits",
    rowCaution: "Safety Caution",
    sameSaltGuidance: (salt) =>
      `Both medicines share the same active salt (${salt}). Do not combine them without asking a doctor or pharmacist which strength suits you.`,
    symptomFitGuidance: (symptom, betterName, otherName) =>
      `For "${symptom}", ${betterName} aligns more closely with this symptom than ${otherName}. Confirm with a doctor or pharmacist before taking.`,
    generalGuidance: (aName, aSym, bName, bSym) =>
      `Compare ${aName} (${aSym}) and ${bName} (${bSym}) below, and confirm with a doctor or pharmacist which medicine to take.`
  },
  hi: {
    eyebrow: "दो दवाइयों की तुलना",
    heading: "दो दवाई फ़ोटो की तुलना करें",
    subtitle:
      "दो दवाइयों की फ़ोटो अपलोड करें, लक्षण चुनें और विवरण साथ-साथ देखें। यह केवल जानकारी के लिए है—दवाई लेने से पहले डॉक्टर या फार्मासिस्ट से पुष्टि अवश्य करें।",
    symptomGroupLabel: "लक्षण के अनुसार चुनें",
    photo1: "फ़ोटो 1 (दवाई A)",
    photo2: "फ़ोटो 2 (दवाई B)",
    select1: "चुनी गई दवाई 1",
    select2: "चुनी गई दवाई 2",
    fileLabel: "अपलोड की गई फ़ाइल",
    unmatchedNotice:
      "फ़ोटो अपलोड हो गई है, लेकिन फ़ाइल नाम से दवाई का स्वतः मिलान नहीं हो सका। कृपया नीचे ड्रॉपडाउन से सही दवाई चुनें।",
    guidancePrefix: "मार्गदर्शन:",
    colPoint: "तुलना बिंदु",
    rowSymptom: "लक्षण / स्थिति",
    rowSalt: "मुख्य साल्ट (Active Salt)",
    rowBestFor: "किस काम आती है",
    rowWhenToChoose: "कब उपयुक्त है",
    rowCaution: "सावधानी",
    sameSaltGuidance: (salt) =>
      `दोनों दवाइयों में एक ही मुख्य साल्ट (${salt}) है। डॉक्टर या फार्मासिस्ट से पूछे बिना दोनों को साथ न लें।`,
    symptomFitGuidance: (symptom, betterName, otherName) =>
      `"${symptom}" के लिए ${betterName}, ${otherName} की तुलना में अधिक उपयुक्त है। लेने से पहले डॉक्टर या फार्मासिस्ट से पुष्टि करें।`,
    generalGuidance: (aName, aSym, bName, bSym) =>
      `नीचे ${aName} (${aSym}) और ${bName} (${bSym}) की तुलना देखें, और कौन-सी दवाई लेनी है इसकी पुष्टि डॉक्टर या फार्मासिस्ट से करें।`
  }
};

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
  const { language } = useLanguage();
  const isHindi = String(language || "").toLowerCase().startsWith("hi");
  const lang = isHindi ? "hi" : "en";
  const copy = UI_TEXT[lang];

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
    return MEDICINE_OPTIONS.filter((m) => m.symptomKey === selectedSymptom);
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
      setScanNotice(copy.unmatchedNotice);
    }
  };

  const medA = MEDICINE_OPTIONS.find((m) => m.id === medAId) || MEDICINE_OPTIONS[0];
  const medB = MEDICINE_OPTIONS.find((m) => m.id === medBId) || MEDICINE_OPTIONS[1];
  const sameSalt = medA.salt.en.toLowerCase() === medB.salt.en.toLowerCase();

  const activeSymptomObj = SYMPTOMS.find((s) => s.id === selectedSymptom);

  const suggestionText = useMemo(() => {
    if (sameSalt && medA.id !== medB.id) {
      return copy.sameSaltGuidance(medA.salt[lang]);
    }
    if (selectedSymptom !== "All" && activeSymptomObj) {
      const aFits = medA.symptomKey === selectedSymptom;
      const bFits = medB.symptomKey === selectedSymptom;
      if (aFits && !bFits) {
        return copy.symptomFitGuidance(activeSymptomObj[lang], medA.name[lang], medB.name[lang]);
      }
      if (bFits && !aFits) {
        return copy.symptomFitGuidance(activeSymptomObj[lang], medB.name[lang], medA.name[lang]);
      }
    }
    return copy.generalGuidance(medA.name[lang], medA.symptom[lang], medB.name[lang], medB.symptom[lang]);
  }, [activeSymptomObj, copy, lang, medA, medB, sameSalt, selectedSymptom]);

  return (
    <section className="panel compare-panel" aria-label={copy.heading}>
      <div className="panel-header">
        <span className="eyebrow">{copy.eyebrow}</span>
        <h2>{copy.heading}</h2>
        <p className="muted">{copy.subtitle}</p>
      </div>

      <div className="compare-controls card">
        <div className="symptom-pills" role="group" aria-label={copy.symptomGroupLabel}>
          {SYMPTOMS.map((sym) => {
            const active = selectedSymptom === sym.id;
            return (
              <button
                key={sym.id}
                type="button"
                className={active ? "button button-primary button-sm" : "button button-secondary button-sm"}
                onClick={() => setSelectedSymptom(sym.id)}
              >
                {sym[lang]}
              </button>
            );
          })}
        </div>

        <div className="compare-selectors">
          <div className="field">
            <label htmlFor="med-img-a">
              <span>{copy.photo1}</span>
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
                alt={imageA?.name ? `${copy.fileLabel}: ${imageA.name}` : copy.photo1}
              />
            )}
            {imageA && (
              <small className="muted">
                {copy.fileLabel}: {imageA.name}
              </small>
            )}
          </div>

          <div className="field">
            <label htmlFor="med-img-b">
              <span>{copy.photo2}</span>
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
                alt={imageB?.name ? `${copy.fileLabel}: ${imageB.name}` : copy.photo2}
              />
            )}
            {imageB && (
              <small className="muted">
                {copy.fileLabel}: {imageB.name}
              </small>
            )}
          </div>
        </div>

        <div className="compare-selectors">
          <label className="field">
            <span>{copy.select1}</span>
            <select value={medAId} onChange={(e) => setMedAId(e.target.value)}>
              {MEDICINE_OPTIONS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name[lang]} — {m.symptom[lang]}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>{copy.select2}</span>
            <select value={medBId} onChange={(e) => setMedBId(e.target.value)}>
              {MEDICINE_OPTIONS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name[lang]} — {m.symptom[lang]}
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
          <strong>{copy.guidancePrefix}</strong> {suggestionText}
        </div>
      </div>

      <div className="compare-table-wrap card">
        <table className="compare-table">
          <thead>
            <tr>
              <th>{copy.colPoint}</th>
              <th>{medA.name[lang]}</th>
              <th>{medB.name[lang]}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>{copy.rowSymptom}</strong></td>
              <td>{medA.symptom[lang]}</td>
              <td>{medB.symptom[lang]}</td>
            </tr>
            <tr>
              <td><strong>{copy.rowSalt}</strong></td>
              <td>{medA.salt[lang]}</td>
              <td>{medB.salt[lang]}</td>
            </tr>
            <tr>
              <td><strong>{copy.rowBestFor}</strong></td>
              <td>{medA.bestFor[lang]}</td>
              <td>{medB.bestFor[lang]}</td>
            </tr>
            <tr>
              <td><strong>{copy.rowWhenToChoose}</strong></td>
              <td>{medA.whenToChoose[lang]}</td>
              <td>{medB.whenToChoose[lang]}</td>
            </tr>
            <tr>
              <td><strong>{copy.rowCaution}</strong></td>
              <td>{medA.caution[lang]}</td>
              <td>{medB.caution[lang]}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
