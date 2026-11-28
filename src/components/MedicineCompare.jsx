import React, { useEffect, useMemo, useState } from "react";
import { useLanguage } from "../i18n.js";
import "./MedicineCompare.css";

const SYMPTOMS = [
  { id: "All", en: "All", hi: "\u0938\u092D\u0940" },
  { id: "Fever", en: "Fever", hi: "\u092C\u0941\u0916\u093E\u0930" },
  { id: "Body Ache & Pain", en: "Body Ache & Pain", hi: "\u0936\u0930\u0940\u0930 \u0926\u0930\u094D\u0926 \u0914\u0930 \u092A\u0940\u0921\u093C\u093E" },
  { id: "Cold & Allergy", en: "Cold & Allergy", hi: "\u0938\u0930\u094D\u0926\u0940 \u0914\u0930 \u090F\u0932\u0930\u094D\u091C\u0940" },
  { id: "Acidity & Gas", en: "Acidity & Gas", hi: "\u090F\u0938\u093F\u0921\u093F\u091F\u0940 \u0914\u0930 \u0917\u0948\u0938" }
];

const MEDICINE_OPTIONS = [
  {
    id: "crocin-500",
    name: { en: "Crocin Advance (500 mg)", hi: "\u0915\u094D\u0930\u094B\u0938\u093F\u0928 \u090F\u0921\u0935\u093E\u0902\u0938 (500 mg)" },
    keywords: ["crocin", "paracetamol", "acetaminophen", "500"],
    symptom: { en: "Fever", hi: "\u092C\u0941\u0916\u093E\u0930" },
    symptomKey: "Fever",
    salt: { en: "Paracetamol (500 mg)", hi: "\u092A\u0948\u0930\u093E\u0938\u093F\u091F\u093E\u092E\u094B\u0932 (500 mg)" },
    bestFor: {
      en: "Mild to moderate fever and simple headache.",
      hi: "\u0939\u0932\u094D\u0915\u0947 \u0938\u0947 \u092E\u0927\u094D\u092F\u092E \u092C\u0941\u0916\u093E\u0930 \u0914\u0930 \u0938\u093E\u092E\u093E\u0928\u094D\u092F \u0938\u093F\u0930\u0926\u0930\u094D\u0926 \u092E\u0947\u0902 \u0909\u092A\u092F\u094B\u0917\u0940\u0964"
    },
    whenToChoose: {
      en: "Often considered first for routine fever when stomach is sensitive.",
      hi: "\u0938\u093E\u092E\u093E\u0928\u094D\u092F \u092C\u0941\u0916\u093E\u0930 \u092E\u0947\u0902 \u0905\u0915\u094D\u0938\u0930 \u092A\u0939\u0932\u0947 \u0935\u093F\u0915\u0932\u094D\u092A \u0915\u0947 \u0930\u0942\u092A \u092E\u0947\u0902 \u0926\u0947\u0916\u0940 \u091C\u093E\u0924\u0940 \u0939\u0948\u0964"
    },
    caution: {
      en: "Avoid combining multiple paracetamol products; check daily dose limit.",
      hi: "\u092A\u0948\u0930\u093E\u0938\u093F\u091F\u093E\u092E\u094B\u0932 \u0935\u093E\u0932\u0940 \u090F\u0915 \u0938\u0947 \u0905\u0927\u093F\u0915 \u0926\u0935\u093E\u090F\u0902 \u0938\u093E\u0925 \u0928 \u0932\u0947\u0902; \u0926\u0948\u0928\u093F\u0915 \u0916\u0941\u0930\u093E\u0915 \u0915\u0940 \u0938\u0940\u092E\u093E \u091C\u093E\u0902\u091A\u0947\u0902\u0964"
    }
  },
  {
    id: "dolo-650",
    name: { en: "Dolo 650 (650 mg)", hi: "\u0921\u094B\u0932\u094B 650 (650 mg)" },
    keywords: ["dolo", "650", "paracetamol", "acetaminophen"],
    symptom: { en: "Fever", hi: "\u092C\u0941\u0916\u093E\u0930" },
    symptomKey: "Fever",
    salt: { en: "Paracetamol (650 mg)", hi: "\u092A\u0948\u0930\u093E\u0938\u093F\u091F\u093E\u092E\u094B\u0932 (650 mg)" },
    bestFor: {
      en: "Fever and body ache where 650 mg strength is advised.",
      hi: "\u092C\u0941\u0916\u093E\u0930 \u0914\u0930 \u0936\u0930\u0940\u0930 \u0926\u0930\u094D\u0926 \u092E\u0947\u0902, \u091C\u0939\u093E\u0901 650 mg \u0915\u094D\u0937\u092E\u0924\u093E \u0915\u0940 \u0938\u0932\u093E\u0939 \u0926\u0940 \u0917\u0908 \u0939\u094B\u0964"
    },
    whenToChoose: {
      en: "Higher strength per tablet than 500 mg; follow doctor guidance.",
      hi: "500 mg \u0915\u0940 \u0924\u0941\u0932\u0928\u093E \u092E\u0947\u0902 \u092A\u094D\u0930\u0924\u093F \u0917\u094B\u0932\u0940 \u0905\u0927\u093F\u0915 \u0915\u094D\u0937\u092E\u0924\u093E; \u0921\u0949\u0915\u094D\u091F\u0930 \u0915\u0940 \u0938\u0932\u093E\u0939 \u0905\u0928\u0941\u0938\u093E\u0930 \u0932\u0947\u0902\u0964"
    },
    caution: {
      en: "Same active salt as Crocin—do not take both together without advice.",
      hi: "\u0915\u094D\u0930\u094B\u0938\u093F\u0928 \u091C\u0948\u0938\u093E \u0939\u0940 \u092E\u0941\u0916\u094D\u092F \u0938\u093E\u0932\u094D\u091F \u0939\u0948\u2014\u092C\u093F\u0928\u093E \u0938\u0932\u093E\u0939 \u0926\u094B\u0928\u094B\u0902 \u0915\u094B \u090F\u0915 \u0938\u093E\u0925 \u0928 \u0932\u0947\u0902\u0964"
    }
  },
  {
    id: "combiflam",
    name: { en: "Combiflam", hi: "\u0915\u0949\u092E\u094D\u092C\u093F\u092B\u094D\u0932\u0947\u092E" },
    keywords: ["combiflam", "ibuprofen", "paracetamol", "400", "325"],
    symptom: { en: "Body Ache & Pain", hi: "\u0936\u0930\u0940\u0930 \u0926\u0930\u094D\u0926 \u0914\u0930 \u092A\u0940\u0921\u093C\u093E" },
    symptomKey: "Body Ache & Pain",
    salt: {
      en: "Ibuprofen (400 mg) + Paracetamol (325 mg)",
      hi: "\u0906\u0907\u092C\u0941\u092A\u094D\u0930\u094B\u092B\u0947\u0928 (400 mg) + \u092A\u0948\u0930\u093E\u0938\u093F\u091F\u093E\u092E\u094B\u0932 (325 mg)"
    },
    bestFor: {
      en: "Pain with inflammation, muscle or joint ache, or fever.",
      hi: "\u0938\u0942\u091C\u0928 \u0915\u0947 \u0938\u093E\u0925 \u0926\u0930\u094D\u0926, \u092E\u093E\u0902\u0938\u092A\u0947\u0936\u093F\u092F\u094B\u0902 \u092F\u093E \u091C\u094B\u0921\u093C\u094B\u0902 \u0915\u0947 \u0926\u0930\u094D\u0926 \u092F\u093E \u092C\u0941\u0916\u093E\u0930 \u092E\u0947\u0902\u0964"
    },
    whenToChoose: {
      en: "Useful when inflammation or pain is prominent and NSAID is suitable.",
      hi: "\u0924\u092C \u0909\u092A\u092F\u094B\u0917\u0940 \u091C\u092C \u0938\u0942\u091C\u0928 \u092F\u093E \u0926\u0930\u094D\u0926 \u0905\u0927\u093F\u0915 \u0939\u094B \u0914\u0930 \u092F\u0939 \u0938\u0902\u092F\u094B\u091C\u0928 \u0909\u092A\u092F\u0941\u0915\u094D\u0924 \u0939\u094B\u0964"
    },
    caution: {
      en: "Take after food; avoid if acidity, ulcer, kidney, or asthma issues exist.",
      hi: "\u0916\u093E\u0928\u0947 \u0915\u0947 \u092C\u093E\u0926 \u0932\u0947\u0902; \u090F\u0938\u093F\u0921\u093F\u091F\u0940, \u0905\u0932\u094D\u0938\u0930, \u0915\u093F\u0921\u0928\u0940 \u092F\u093E \u0905\u0938\u094D\u0925\u092E\u093E \u0915\u0940 \u0938\u092E\u0938\u094D\u092F\u093E \u0939\u094B \u0924\u094B \u0938\u093E\u0935\u0927\u093E\u0928\u0940 \u0930\u0916\u0947\u0902\u0964"
    }
  },
  {
    id: "cetirizine-10",
    name: { en: "Cetirizine 10 mg", hi: "\u0938\u093F\u091F\u093F\u0930\u093F\u091C\u093F\u0928 10 mg" },
    keywords: ["cetirizine", "allergy", "cold", "10"],
    symptom: { en: "Cold & Allergy", hi: "\u0938\u0930\u094D\u0926\u0940 \u0914\u0930 \u090F\u0932\u0930\u094D\u091C\u0940" },
    symptomKey: "Cold & Allergy",
    salt: {
      en: "Cetirizine Hydrochloride (10 mg)",
      hi: "\u0938\u093F\u091F\u093F\u0930\u093F\u091C\u093F\u0928 \u0939\u093E\u0907\u0921\u094D\u0930\u094B\u0915\u094D\u0932\u094B\u0930\u093E\u0907\u0921 (10 mg)"
    },
    bestFor: {
      en: "Sneezing, runny nose, itching, and allergic cold symptoms.",
      hi: "\u091B\u0940\u0902\u0915, \u092C\u0939\u0924\u0940 \u0928\u093E\u0915, \u0916\u0941\u091C\u0932\u0940 \u0914\u0930 \u090F\u0932\u0930\u094D\u091C\u0940 \u0938\u0947 \u091C\u0941\u0921\u093C\u0947 \u091C\u0941\u0915\u093E\u092E \u0915\u0947 \u0932\u0915\u094D\u0937\u0923\u094B\u0902 \u092E\u0947\u0902\u0964"
    },
    whenToChoose: {
      en: "Targets allergy or cold symptoms—not meant for fever or body pain.",
      hi: "\u090F\u0932\u0930\u094D\u091C\u0940 \u092F\u093E \u091C\u0941\u0915\u093E\u092E \u0915\u0947 \u0932\u0915\u094D\u0937\u0923\u094B\u0902 \u0915\u0947 \u0932\u093F\u090F; \u092C\u0941\u0916\u093E\u0930 \u092F\u093E \u0936\u0930\u0940\u0930 \u0926\u0930\u094D\u0926 \u0915\u0947 \u0932\u093F\u090F \u0928\u0939\u0940\u0902\u0964"
    },
    caution: {
      en: "May cause mild drowsiness in some people; be careful while driving.",
      hi: "\u0915\u0941\u091B \u0932\u094B\u0917\u094B\u0902 \u092E\u0947\u0902 \u0939\u0932\u094D\u0915\u0940 \u0928\u0940\u0902\u0926 \u092F\u093E \u0938\u0941\u0938\u094D\u0924\u0940 \u0906 \u0938\u0915\u0924\u0940 \u0939\u0948; \u0935\u093E\u0939\u0928 \u091A\u0932\u093E\u0924\u0947 \u0938\u092E\u092F \u0927\u094D\u092F\u093E\u0928 \u0930\u0916\u0947\u0902\u0964"
    }
  },
  {
    id: "pan-40",
    name: { en: "Pan 40 (Pantoprazole 40 mg)", hi: "\u092A\u0948\u0928 40 (\u092A\u0948\u0902\u091F\u094B\u092A\u094D\u0930\u093E\u091C\u094B\u0932 40 mg)" },
    keywords: ["pan 40", "pan-40", "pan40", "pantoprazole", "acidity", "gas", "40"],
    symptom: { en: "Acidity & Gas", hi: "\u090F\u0938\u093F\u0921\u093F\u091F\u0940 \u0914\u0930 \u0917\u0948\u0938" },
    symptomKey: "Acidity & Gas",
    salt: { en: "Pantoprazole (40 mg)", hi: "\u092A\u0948\u0902\u091F\u094B\u092A\u094D\u0930\u093E\u091C\u094B\u0932 (40 mg)" },
    bestFor: {
      en: "Acid reflux, heartburn, and stomach acid irritation.",
      hi: "\u090F\u0938\u093F\u0921 \u0930\u093F\u092B\u094D\u0932\u0915\u094D\u0938, \u0938\u0940\u0928\u0947 \u092E\u0947\u0902 \u091C\u0932\u0928 \u0914\u0930 \u092A\u0947\u091F \u092E\u0947\u0902 \u090F\u0938\u093F\u0921 \u0915\u0940 \u091C\u0932\u0928 \u092E\u0947\u0902\u0964"
    },
    whenToChoose: {
      en: "Reduces stomach acid as advised by a doctor or pharmacist.",
      hi: "\u0921\u0949\u0915\u094D\u091F\u0930 \u092F\u093E \u092B\u093E\u0930\u094D\u092E\u093E\u0938\u093F\u0938\u094D\u091F \u0915\u0940 \u0938\u0932\u093E\u0939 \u0915\u0947 \u0905\u0928\u0941\u0938\u093E\u0930 \u092A\u0947\u091F \u0915\u093E \u090F\u0938\u093F\u0921 \u0915\u092E \u0915\u0930\u0928\u0947 \u092E\u0947\u0902\u0964"
    },
    caution: {
      en: "Does not treat fever or allergy; consult doctor for ongoing symptoms.",
      hi: "\u092C\u0941\u0916\u093E\u0930 \u092F\u093E \u090F\u0932\u0930\u094D\u091C\u0940 \u0915\u093E \u0907\u0932\u093E\u091C \u0928\u0939\u0940\u0902 \u0939\u0948; \u0932\u0917\u093E\u0924\u093E\u0930 \u0932\u0915\u094D\u0937\u0923 \u0930\u0939\u0928\u0947 \u092A\u0930 \u0921\u0949\u0915\u094D\u091F\u0930 \u0938\u0947 \u0926\u093F\u0916\u093E\u090F\u0902\u0964"
    }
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
  const { language, t } = useLanguage();
  const isHindi = String(language || "").toLowerCase().startsWith("hi");
  const lang = isHindi ? "hi" : "en";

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
      setScanNotice(
        t("Photo uploaded, but no known medicine matched the filename. Please choose the exact medicines from the dropdowns below.")
      );
    }
  };

  const medA = MEDICINE_OPTIONS.find((m) => m.id === medAId) || MEDICINE_OPTIONS[0];
  const medB = MEDICINE_OPTIONS.find((m) => m.id === medBId) || MEDICINE_OPTIONS[1];
  const sameSalt = medA.salt.en.toLowerCase() === medB.salt.en.toLowerCase();
  const activeSymptomObj = SYMPTOMS.find((s) => s.id === selectedSymptom);

  const suggestionText = useMemo(() => {
    if (sameSalt && medA.id !== medB.id) {
      return isHindi
        ? `\u0926\u094B\u0928\u094B\u0902 \u0926\u0935\u093E\u0907\u092F\u094B\u0902 \u092E\u0947\u0902 \u090F\u0915 \u0939\u0940 \u092E\u0941\u0916\u094D\u092F \u0938\u093E\u0932\u094D\u091F (${medA.salt.hi}) \u0939\u0948\u0964 \u0921\u0949\u0915\u094D\u091F\u0930 \u092F\u093E \u092B\u093E\u0930\u094D\u092E\u093E\u0938\u093F\u0938\u094D\u091F \u0938\u0947 \u092A\u0942\u091B\u0947 \u092C\u093F\u0928\u093E \u0926\u094B\u0928\u094B\u0902 \u0915\u094B \u0938\u093E\u0925 \u0928 \u0932\u0947\u0902\u0964`
        : `Both medicines share the same active salt (${medA.salt.en}). Do not combine them without asking a doctor or pharmacist which strength suits you.`;
    }
    if (selectedSymptom !== "All" && activeSymptomObj) {
      const aFits = medA.symptomKey === selectedSymptom;
      const bFits = medB.symptomKey === selectedSymptom;
      if (aFits && !bFits) {
        return isHindi
          ? `"${activeSymptomObj.hi}" \u0915\u0947 \u0932\u093F\u090F ${medA.name.hi}, ${medB.name.hi} \u0915\u0940 \u0924\u0941\u0932\u0928\u093E \u092E\u0947\u0902 \u0905\u0927\u093F\u0915 \u0909\u092A\u092F\u0941\u0915\u094D\u0924 \u0939\u0948\u0964 \u0932\u0947\u0928\u0947 \u0938\u0947 \u092A\u0939\u0932\u0947 \u0921\u0949\u0915\u094D\u091F\u0930 \u092F\u093E \u092B\u093E\u0930\u094D\u092E\u093E\u0938\u093F\u0938\u094D\u091F \u0938\u0947 \u092A\u0941\u0937\u094D\u091F\u093F \u0915\u0930\u0947\u0902\u0964`
          : `For "${activeSymptomObj.en}", ${medA.name.en} aligns more closely with this symptom than ${medB.name.en}. Confirm with a doctor or pharmacist before taking.`;
      }
      if (bFits && !aFits) {
        return isHindi
          ? `"${activeSymptomObj.hi}" \u0915\u0947 \u0932\u093F\u090F ${medB.name.hi}, ${medA.name.hi} \u0915\u0940 \u0924\u0941\u0932\u0928\u093E \u092E\u0947\u0902 \u0905\u0927\u093F\u0915 \u0909\u092A\u092F\u0941\u0915\u094D\u0924 \u0939\u0948\u0964 \u0932\u0947\u0928\u0947 \u0938\u0947 \u092A\u0939\u0932\u0947 \u0921\u0949\u0915\u094D\u091F\u0930 \u092F\u093E \u092B\u093E\u0930\u094D\u092E\u093E\u0938\u093F\u0938\u094D\u091F \u0938\u0947 \u092A\u0941\u0937\u094D\u091F\u093F \u0915\u0930\u0947\u0902\u0964`
          : `For "${activeSymptomObj.en}", ${medB.name.en} aligns more closely with this symptom than ${medA.name.en}. Confirm with a doctor or pharmacist before taking.`;
      }
    }
    return isHindi
      ? `\u0928\u0940\u091A\u0947 ${medA.name.hi} (${medA.symptom.hi}) \u0914\u0930 ${medB.name.hi} (${medB.symptom.hi}) \u0915\u0940 \u0924\u0941\u0932\u0928\u093E \u0926\u0947\u0916\u0947\u0902, \u0914\u0930 \u0915\u094C\u0928-\u0938\u0940 \u0926\u0935\u093E\u0908 \u0932\u0947\u0928\u0940 \u0939\u0948 \u0907\u0938\u0915\u0940 \u092A\u0941\u0937\u094D\u091F\u093F \u0921\u0949\u0915\u094D\u091F\u0930 \u092F\u093E \u092B\u093E\u0930\u094D\u092E\u093E\u0938\u093F\u0938\u094D\u091F \u0938\u0947 \u0915\u0930\u0947\u0902\u0964`
      : `Compare ${medA.name.en} (${medA.symptom.en}) and ${medB.name.en} (${medB.symptom.en}) below, and confirm with a doctor or pharmacist which medicine to take.`;
  }, [activeSymptomObj, isHindi, medA, medB, sameSalt, selectedSymptom]);

  return (
    <section className="panel compare-panel" aria-label={t("Compare Two Medicine Photos")}>
      <div className="panel-header">
        <span className="eyebrow">{t("TWO-IMAGE MEDICINE COMPARE")}</span>
        <h2>{t("Compare Two Medicine Photos")}</h2>
        <p className="muted">
          {t("Upload two medicine photos, select a symptom, and compare details side by side. Decision-support only—confirm with a doctor or pharmacist before taking any medicine.")}
        </p>
      </div>

      <div className="compare-controls card">
        <div className="symptom-pills" role="group" aria-label={t("Filter by symptom")}>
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
              <span>{t("Photo 1 (Medicine A)")}</span>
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
                alt={imageA?.name ? `${t("Uploaded file")}: ${imageA.name}` : t("Photo 1 (Medicine A)")}
              />
            )}
            {imageA && (
              <small className="muted">
                {t("Uploaded file")}: {imageA.name}
              </small>
            )}
          </div>

          <div className="field">
            <label htmlFor="med-img-b">
              <span>{t("Photo 2 (Medicine B)")}</span>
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
                alt={imageB?.name ? `${t("Uploaded file")}: ${imageB.name}` : t("Photo 2 (Medicine B)")}
              />
            )}
            {imageB && (
              <small className="muted">
                {t("Uploaded file")}: {imageB.name}
              </small>
            )}
          </div>
        </div>

        <div className="compare-selectors">
          <label className="field">
            <span>{t("Selected Medicine 1")}</span>
            <select value={medAId} onChange={(e) => setMedAId(e.target.value)}>
              {MEDICINE_OPTIONS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name[lang]} — {m.symptom[lang]}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>{t("Selected Medicine 2")}</span>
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
          <strong>{t("Guidance:")}</strong> {suggestionText}
        </div>
      </div>

      <div className="compare-table-wrap card">
        <table className="compare-table">
          <thead>
            <tr>
              <th>{t("Comparison Point")}</th>
              <th>{medA.name[lang]}</th>
              <th>{medB.name[lang]}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>{t("Symptom / Condition")}</strong></td>
              <td>{medA.symptom[lang]}</td>
              <td>{medB.symptom[lang]}</td>
            </tr>
            <tr>
              <td><strong>{t("Active Salt")}</strong></td>
              <td>{medA.salt[lang]}</td>
              <td>{medB.salt[lang]}</td>
            </tr>
            <tr>
              <td><strong>{t("Best For")}</strong></td>
              <td>{medA.bestFor[lang]}</td>
              <td>{medB.bestFor[lang]}</td>
            </tr>
            <tr>
              <td><strong>{t("When It Fits")}</strong></td>
              <td>{medA.whenToChoose[lang]}</td>
              <td>{medB.whenToChoose[lang]}</td>
            </tr>
            <tr>
              <td><strong>{t("Safety Caution")}</strong></td>
              <td>{medA.caution[lang]}</td>
              <td>{medB.caution[lang]}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
