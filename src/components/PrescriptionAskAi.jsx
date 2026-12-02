import React, { useEffect, useMemo, useState } from "react";
import { useLanguage } from "../i18n.js";
import { translateMedicalText } from "../medicalTranslation.js";

const QUICK_QUESTIONS = [
  "Is prescription mein kya-kya likha hai?",
  "Prescription ka poora khulasa kya hai?",
  "Kaunsi dawaiyan di gayi hain?",
  "Sabhi tablets ke naam kya hain?",
  "Sabhi capsules ke naam kya hain?",
  "Koi syrup ya liquid medicine likhi hai?",
  "Koi injection likha hai?",
  "Koi eye ya ear drop likha hai?",
  "Koi ointment ya cream likhi hai?",
  "Dawai ki dose kya hai?",
  "Dawai ki strength (mg/ml) kya likhi hai?",
  "Dawai kab leni hai?",
  "Dawai din mein kitni baar leni hai?",
  "Subah ki dawai kaunsi hai?",
  "Dopahar ya shaam ki dawai kaunsi hai?",
  "Raat ko sone se pehle kaunsi dawai leni hai?",
  "Khali pet kaunsi dawai leni hai?",
  "Khane se pehle kaunsi dawai leni hai?",
  "Khane ke baad kaunsi dawai leni hai?",
  "Kitne din tak dawai leni hai?",
  "Kitne hafton ya mahino ka course hai?",
  "Doctor ka naam kya hai?",
  "Doctor ki degree ya qualification kya likhi hai?",
  "Doctor ka registration number diya hai?",
  "Hospital ya clinic ka naam kya hai?",
  "Hospital ya clinic ka address kya likha hai?",
  "Hospital ya clinic ka phone number diya hai?",
  "OPD ya department ka zikr hai?",
  "Prescription ki date kya hai?",
  "Kis tarikh ko prescription banaya gaya?",
  "Patient ka naam kya hai?",
  "Patient ki umar (age) kya likhi hai?",
  "Patient ka gender kya likha hai?",
  "Patient ID ya mobile number diya hai?",
  "Diagnosis ya bimari ka kya zikr hai?",
  "Symptoms ya lakshan kya likhe hain?",
  "Follow-up ki date ya nirdesh diya hai?",
  "Koi special instruction ya note likha hai?",
  "Paani ya doodh ke saath lene ka nirdesh hai?",
  "Koi dawai zaroorat padne par (SOS) leni hai?",
  "Antibiotic di gayi hai kya?",
  "Painkiller ya bukhar ki dawai hai kya?",
  "Gas ya acidity ki dawai hai kya?",
  "Vitamin ya supplement likha hai kya?",
  "Allergy ya side effect ka koi zikr hai?",
  "Koi parhez ya diet instruction likha hai?",
  "Next visit kab karne ko kaha gaya hai?",
  "Emergency ya warning sign ka koi zikr hai?",
  "Dawai ka total kitna stock chahiye?",
  "Kya koi dawai refil karne ka zikr hai?",
  "What medicines are listed in this prescription?",
  "What is the dosage of each medicine?",
  "How often should I take the medicines?",
  "When should I take the morning dose?",
  "When should I take the night dose?",
  "Should medicines be taken before or after meals?",
  "For how many days is the treatment prescribed?",
  "Who is the prescribing doctor?",
  "What is the doctor qualification?",
  "What is the hospital or clinic name?",
  "What is the hospital address or contact?",
  "What is the prescription date?",
  "What are the patient details?",
  "What is the patient age and gender?",
  "What diagnosis or condition is mentioned?",
  "Are there any special instructions or notes?",
  "Is a follow-up visit mentioned?",
  "Are any SOS medicines prescribed?",
  "Any dietary or lifestyle advice mentioned?",
  "Any warning or precaution mentioned?",
  "Kya ismein Paracetamol ka zikr hai?",
  "Kya ismein Amoxicillin ya antibiotic hai?",
  "Kya ismein Pantoprazole ya omeprazole hai?",
  "Kya ismein Azithromycin ka zikr hai?",
  "Kya ismein Cetirizine ya levocetirizine hai?",
  "Kya ismein Ibuprofen ya diclofenac hai?",
  "Kya ismein Metformin ka zikr hai?",
  "Kya ismein Atorvastatin ka zikr hai?",
  "Kya ismein Montelukast ka zikr hai?",
  "Kya ismein Vitamin D ya B12 likha hai?",
  "Kya ismein ORS ya electrolyte ka zikr hai?",
  "Kya ismein inhaler ya nebulizer likha hai?",
  "Kya ismein nasal spray ya drop hai?",
  "Kya ismein gel ya lotion likha hai?",
  "Kya ismein BP ya sugar ki dawai hai?",
  "Kya ismein cough syrup ka zikr hai?",
  "Kya ismein antacid ka zikr hai?",
  "Kya ismein probiotic ka zikr hai?",
  "Kya ismein calcium ya iron likha hai?",
  "Kya ismein rest karne ki salah hai?",
  "Kya ismein paani zyada peene ko kaha hai?",
  "Kya ismein alcohol ya smoking avoid karne ko kaha hai?",
  "Kya ismein driving avoid karne ka zikr hai?",
  "Kya ismein refill ya repeat prescription likha hai?",
  "Kya ismein pharmacy ya chemist ka naam hai?",
  "Kya ismein consultation fee ya receipt number hai?",
  "Kya ismein ward ya bed number likha hai?",
  "Kya ismein referral ka zikr hai?",
  "Kya ismein signature ya stamp ka zikr hai?",
  "Is prescription mein aur kaunsi extra detail hai?",
];

const LAB_OUT_OF_SCOPE_REGEX =
  /\b(lab report|blood test|urine test|haemoglobin|hemoglobin|wbc|rbc|platelet|hba1c|cholesterol|hdl|ldl|triglyceride|creatinine|urea|tsh|bilirubin|sgpt|sgot|reference range|normal range|pathology|xray|x-ray|mri|ct scan|ultrasound)\b/i;

const MED_REGEX =
  /\b(tab|tablet|cap|capsule|syp|syrup|inj|injection|drop|drops|ointment|cream|gel|spray|inhaler|lotion|mg|ml|mcg|iu|goli)\b/i;

const DOSE_TIMING_REGEX =
  /\b(\d+\s*(mg|ml|mcg|g|gm|iu|tab|tablet|cap|capsule|drop|drops|puff|goli)|od|bd|tds|qid|sos|hs|am|pm|before\s*(food|meal)|after\s*(food|meal)|khali\s*pet|khane\s*(ke\s*baad|se\s*pehle)|subah|shaam|raat|morning|evening|night|once|twice|thrice|daily|1-0-1|1-1-1|0-0-1|0-1-1|1-0-0)\b/i;

const DURATION_REGEX =
  /\b(\d+\s*(din|day|days|week|weeks|hafte|month|months|mahine)|for\s+\d+\s*(days?|weeks?|months?|din|hafte|mahine)|duration)\b/i;

const DOCTOR_REGEX =
  /\b(dr\.?|doctor|physician|consultant|mbbs|md|ms|bams|bhms|dm|mch|regd|reg\.?\s*no)\b/i;

const HOSPITAL_REGEX =
  /\b(hospital|clinic|centre|center|aspataal|aspatal|nursing\s*home|health\s*care|healthcare|medical\s*(centre|center|hall|institute)|opd|pharmacy|chemist)\b/i;

const DATE_REGEX =
  /(\bdate\b|\bdated\b|\bdinank\b|\btarikh\b|\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b|\b\d{1,2}\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*,?\s*\d{0,4}\b)/i;

const PATIENT_REGEX =
  /\b(patient|mareez|mariz|age|umar|gender|sex|\d+\s*(yr|yrs|year|years|y)\b|m\/|f\/)\b/i;

function normalizeText(text) {
  return String(text || "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .trim();
}

function getLines(text) {
  return normalizeText(text)
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

function refuseAnswer(question, reason = "missing") {
  if (reason === "lab") {
    return `Ye prescription hai, isse ye extract nahi ho sakta. "${question}" lab report se juda hai aur is prescription mein nahi hai.`;
  }
  return `Ye prescription hai, isse ye extract nahi ho sakta. Is prescription mein "${question}" se judi koi jaankari nahi hai.`;
}

function joinNatural(items) {
  const unique = [...new Set(items.map((x) => String(x || "").trim()).filter(Boolean))];
  if (unique.length === 0) return "";
  if (unique.length === 1) return unique[0];
  if (unique.length === 2) return `${unique[0]} aur ${unique[1]}`;
  return `${unique.slice(0, -1).join(", ")} aur ${unique[unique.length - 1]}`;
}

function smartLocalFallback(question, rawText) {
  const text = normalizeText(rawText);
  if (!text) {
    return "Pehle prescription ka text extract karo, phir kuch bhi poochho.";
  }

  const q = String(question || "").trim();
  const qLower = q.toLowerCase();
  const lines = getLines(text);

  if (LAB_OUT_OF_SCOPE_REGEX.test(qLower)) {
    return refuseAnswer(q, "lab");
  }

  if (/^(hi+|hello+|hey+|namaste|ok|okay|thanks|thank you|shukriya|theek hai|thik hai|acha|achha)\b/i.test(qLower) && qLower.length <= 24) {
    return "Haan, is prescription mein jo bhi likha hai uske baare mein poochho — main yahin se samjhaunga.";
  }

  if (/\b(kya-kya|kya likha|kya hai|poora|pura|sab batao|summary|overview|khulasa|samjhao)\b/i.test(qLower)) {
    return `Is prescription ke mutabik yahan yeh jaankari di gayi hai: ${joinNatural(lines.slice(0, 14))}. Kisi khaas cheez ke baare mein poochhna ho to batao.`;
  }

  const asksDuration = /\b(kitne din|kitne weeks|kitne hafte|kitne mahine|duration|days|weeks|months|kab tak|course)\b/i.test(qLower);
  const asksDoseTiming = /\b(dose|dosage|strength|timing|time|kab|kitni|subah|shaam|raat|khane|meal|before|after|od|bd|tds|hs|frequency|baar)\b/i.test(qLower);
  const asksMed = /\b(dawai|dawaiyan|medicine|medicines|tablet|tab|capsule|cap|syrup|syp|injection|inj|drop|drops|ointment|cream|gel|spray|inhaler|lotion|goli)\b/i.test(qLower);
  const asksDoctor = /\b(doctor|dr\.?|physician|consultant|kisne likha|qualification|degree|registration)\b/i.test(qLower);
  const asksHospital = /\b(hospital|clinic|centre|center|aspataal|aspatal|nursing\s*home|opd|pharmacy|chemist|address)\b/i.test(qLower);
  const asksDate = /\b(date|dated|dinank|tarikh|kab ka|kab ki)\b/i.test(qLower);
  const asksPatient = /\b(patient|mareez|mariz|age|umar|gender|sex)\b/i.test(qLower);

  if (asksDuration) {
    const found = lines.filter((l) => DURATION_REGEX.test(l));
    return found.length ? `Prescription ke hisaab se dawai ki avdhi yeh hai: ${joinNatural(found)}.` : refuseAnswer(q);
  }

  if (asksDoseTiming) {
    const found = lines.filter((l) => DOSE_TIMING_REGEX.test(l));
    return found.length ? `Dose aur timing ke baare mein yahan yeh likha hai: ${joinNatural(found)}.` : refuseAnswer(q);
  }

  if (asksMed) {
    const found = lines.filter((l) => MED_REGEX.test(l));
    return found.length ? `Is prescription mein yeh dawaiyan di gayi hain: ${joinNatural(found)}.` : refuseAnswer(q);
  }

  if (asksDoctor && asksHospital) {
    const docs = lines.filter((l) => DOCTOR_REGEX.test(l));
    const hos = lines.filter((l) => HOSPITAL_REGEX.test(l));
    const combined = [...new Set([...docs, ...hos])];
    return combined.length ? `Doctor aur hospital/clinic ki jaankari yeh hai: ${joinNatural(combined)}.` : refuseAnswer(q);
  }

  if (asksDoctor) {
    const found = lines.filter((l) => DOCTOR_REGEX.test(l));
    return found.length ? `Doctor ke baare mein yahan yeh darj hai: ${joinNatural(found)}.` : refuseAnswer(q);
  }

  if (asksHospital) {
    const found = lines.filter((l) => HOSPITAL_REGEX.test(l));
    return found.length ? `Hospital/clinic ki jaankari yeh hai: ${joinNatural(found)}.` : refuseAnswer(q);
  }

  if (asksDate) {
    const found = lines.filter((l) => DATE_REGEX.test(l));
    return found.length ? `Prescription ki date yahan yeh darj hai: ${joinNatural(found)}.` : refuseAnswer(q);
  }

  if (asksPatient) {
    const found = lines.filter((l) => PATIENT_REGEX.test(l));
    return found.length ? `Patient se judi jaankari yeh hai: ${joinNatural(found)}.` : refuseAnswer(q);
  }

  const stopWords = new Set([
    "kya", "hai", "hain", "ka", "ki", "ke", "mein", "me", "se", "aur", "ya",
    "batao", "bataiye", "bata", "poochho", "puchho", "sawaal", "is", "iss", "ye", "wo",
    "what", "is", "in", "the", "of", "for", "my", "this", "tell", "me", "about",
    "kaun", "kaunsi", "kaunsa", "naam", "name", "detail", "details", "jaankari",
    "zikr", "likha", "likhi", "gaya", "gayi", "diya", "di", "koi",
  ]);

  const tokens = qLower
    .replace(/[^a-z0-9\u0900-\u097f.%/-]+/gi, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !stopWords.has(t));

  if (!tokens.length) {
    return refuseAnswer(q);
  }

  const matched = lines.filter((line) => {
    const lLower = line.toLowerCase();
    return tokens.some((tok) => {
      if (lLower.includes(tok)) return true;
      if (tok.length >= 4) {
        return lLower.includes(tok.slice(0, Math.max(3, Math.floor(tok.length * 0.75))));
      }
      return false;
    });
  });

  if (matched.length > 0) {
    return `Prescription mein is baare mein yeh likha hai: ${joinNatural(matched.slice(0, 8))}.`;
  }

  return refuseAnswer(q);
}

export default function PrescriptionAskAi({ prescriptionText = "" }) {
  const { language, t } = useLanguage();
  const [question, setQuestion] = useState("");
  const [filterText, setFilterText] = useState("");
  const [showAll100, setShowAll100] = useState(false);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [visibleQuestions, setVisibleQuestions] = useState(QUICK_QUESTIONS);

  useEffect(() => {
    let active = true;
    void translateMedicalText(QUICK_QUESTIONS, language, language === "hi-IN" ? "en-IN" : "hi-IN")
      .then((questions) => {
        if (active) setVisibleQuestions(questions);
      })
      .catch(() => {
        if (active) setVisibleQuestions(QUICK_QUESTIONS);
      });
    return () => { active = false; };
  }, [language]);

  useEffect(() => {
    let active = true;
    const aiMessages = messages
      .map((message, index) => ({ message, index }))
      .filter(({ message }) => message.role === "ai" && typeof message.sourceText === "string");
    if (!aiMessages.length) return undefined;

    void translateMedicalText(
      aiMessages.map(({ message }) => message.sourceText),
      language,
      "auto",
    ).then((translations) => {
      if (!active) return;
      setMessages((current) => {
        let changed = false;
        const next = [...current];
        aiMessages.forEach(({ index }, resultIndex) => {
          const text = translations[resultIndex];
          if (next[index]?.text !== text) {
            next[index] = { ...next[index], text };
            changed = true;
          }
        });
        return changed ? next : current;
      });
    }).catch(() => {});
    return () => { active = false; };
  }, [language, messages]);

  useEffect(() => {
    const trimmed = normalizeText(prescriptionText);
    if (!trimmed) {
      setMessages([]);
      return;
    }

    setMessages([
      {
        id: "rx-ready",
        role: "ai",
        text: "Prescription is ready. Ask questions about information written on it.",
        sourceText: "Prescription is ready. Ask questions about information written on it.",
        sourceLanguage: "en-IN",
      },
    ]);
  }, [prescriptionText]);

  const filteredQuestions = useMemo(() => {
    const f = filterText.trim().toLowerCase();
    const list = f
      ? visibleQuestions.filter((item) => item.toLowerCase().includes(f))
      : visibleQuestions;
    return showAll100 || f ? list : list.slice(0, 12);
  }, [filterText, showAll100, visibleQuestions]);

  if (!normalizeText(prescriptionText)) {
    return null;
  }

  const handleAsk = async (promptText) => {
    const finalQ = String(promptText ?? question).trim();
    if (!finalQ || loading) return;

    const userMsg = {
      id: `rxu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: "user",
      text: finalQ,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (promptText === undefined) {
      setQuestion("");
    }
    setLoading(true);

    try {
      const res = await fetch("/api/prescription/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: finalQ,
          prescriptionText,
          history: nextHistory.slice(-8),
          language,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data?.answer) {
          setMessages((prev) => [
            ...prev,
            {
              id: `rxa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              role: "ai",
              text: String(data.answer),
              sourceText: String(data.answer),
              sourceLanguage: language,
            },
          ]);
          setLoading(false);
          return;
        }
      }
    } catch {
      // Backend off ya key na ho to smart local fallback chalega
    }

    const fallbackReply = smartLocalFallback(finalQ, prescriptionText);
    let displayReply = fallbackReply;
    if (language === "hi-IN") {
      try {
        [displayReply] = await translateMedicalText([fallbackReply], language, "en-IN");
      } catch {
        displayReply = fallbackReply;
      }
    }
    setMessages((prev) => [
      ...prev,
      {
        id: `rxa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: "ai",
        text: displayReply,
        sourceText: displayReply,
        sourceLanguage: language,
      },
    ]);
    setLoading(false);
  };

  return (
    <div
      style={{
        marginTop: 18,
        padding: 16,
        borderRadius: 12,
        border: "1px solid #cbd5e1",
        background: "#f8fafc",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <h3 style={{ margin: 0, fontSize: 17, color: "#0f172a" }}>{t("Ask AI — Prescription Assistant")}</h3>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 12, color: "#0f766e", fontWeight: 600 }}>{t("{count} questions ready", { count: QUICK_QUESTIONS.length })}</span>
          <button
            type="button"
            onClick={() => setShowAll100((prev) => !prev)}
            style={{
              padding: "4px 10px",
              borderRadius: 6,
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              color: "#0f172a",
              fontSize: 11,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {showAll100 ? t("Show fewer questions") : t("Show all questions")}
          </button>
        </div>
      </div>

      <p style={{ margin: "6px 0 10px", fontSize: 13, color: "#475569" }}>
        {t("Ask about the information in this prescription. The assistant will say when information is missing or not included in the prescription.")}
      </p>

      <input
        type="text"
        value={filterText}
        onChange={(e) => setFilterText(e.target.value)}
        placeholder={t("Search questions (for example: date, doctor, dose, medicine)…")}
        style={{
          width: "100%",
          boxSizing: "border-box",
          padding: "7px 10px",
          borderRadius: 8,
          border: "1px solid #cbd5e1",
          fontSize: 12,
          background: "#ffffff",
          marginBottom: 10,
        }}
      />

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 7,
          marginBottom: 12,
          maxHeight: 150,
          overflowY: "auto",
          paddingRight: 4,
        }}
      >
        {filteredQuestions.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => void handleAsk(q)}
            disabled={loading}
            style={{
              padding: "5px 10px",
              borderRadius: 999,
              border: "1px solid #0d9488",
              background: "#ffffff",
              color: "#0f766e",
              fontSize: 11,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {q}
          </button>
        ))}
      </div>

      <div
        style={{
          maxHeight: 340,
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: 10,
          padding: 10,
          borderRadius: 10,
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          marginBottom: 12,
        }}
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            style={{
              alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
              maxWidth: "92%",
              padding: "10px 12px",
              borderRadius: 10,
              background: msg.role === "user" ? "#0d9488" : "#f1f5f9",
              color: msg.role === "user" ? "#ffffff" : "#0f172a",
              fontSize: 13,
              lineHeight: 1.5,
              whiteSpace: "pre-line",
            }}
          >
            {msg.text}
          </div>
        ))}
        {loading && <div style={{ fontSize: 12, color: "#64748b" }}>{t("Preparing an answer…")}</div>}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleAsk(question);
        }}
        style={{ display: "flex", gap: 8 }}
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={t("Ask a question about this prescription…")}
          style={{
            flex: 1,
            padding: "9px 12px",
            borderRadius: 8,
            border: "1px solid #cbd5e1",
            fontSize: 13,
            background: "#ffffff",
          }}
        />
        <button
          type="submit"
          disabled={loading || !question.trim()}
          style={{
            padding: "9px 16px",
            borderRadius: 8,
            border: "none",
            background: !loading && question.trim() ? "#0d9488" : "#94a3b8",
            color: "#ffffff",
            fontSize: 13,
            fontWeight: 600,
            cursor: !loading && question.trim() ? "pointer" : "not-allowed",
          }}
        >
          {t("Ask AI")}
        </button>
      </form>
    </div>
  );
}
