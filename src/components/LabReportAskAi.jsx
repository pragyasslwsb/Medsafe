import React, { useEffect, useState } from "react";
import { useLanguage } from "../i18n.js";
import { translateMedicalText } from "../medicalTranslation.js";

const QUICK_QUESTIONS = [
  "Is lab report mein kya hai?",
  "Kaunsi values high ya low lag rahi hain?",
  "Doctor se kya poochhna chahiye?",
  "Reference range ka kya matlab hai?",
];

function parseLines(text) {
  return String(text || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

function findTestLines(lines) {
  return lines.filter((line) =>
    /\b(hb|haemoglobin|hemoglobin|wbc|rbc|platelet|glucose|blood sugar|hba1c|cholesterol|hdl|ldl|triglyceride|creatinine|urea|tsh|t3|t4|vitamin|b12|vit d|bilirubin|sgpt|sgot|alt|ast|mcv|mch|mchc|esr|crp|mg\/dl|g\/dl|mmol|iu\/l|u\/l|cells\/ul|10\^3|10\^6)\b/i.test(
      line
    )
  );
}

function findFlaggedLines(lines) {
  return lines.filter((line) =>
    /\b(high|low|elevated|decreased|abnormal|borderline|deficient|insufficient|positive|reactive|\bH\b|\bL\b)\b/i.test(
      line
    )
  );
}

function buildLabReportSummary(text) {
  const clean = String(text || "").trim();
  if (!clean) {
    return "Pehle lab report ki photo upload karke text extract karein.";
  }

  const lines = parseLines(clean);
  const testLines = findTestLines(lines);
  const flaggedLines = findFlaggedLines(lines);

  const parts = ["Lab Report ka aasan khulasa:"];

  if (testLines.length > 0) {
    parts.push(`• Mili test/value lines: ${testLines.slice(0, 10).join("  |  ")}`);
  } else {
    parts.push(
      `• Lab report se ${lines.length} lines extract hui hain. Agar koi number ya test name thoda galat scan hua ho to upar text box mein sudhar sakti ho.`
    );
  }

  if (flaggedLines.length > 0) {
    parts.push(`• High / Low / Flagged hint wali lines: ${flaggedLines.slice(0, 8).join("  |  ")}`);
  } else {
    parts.push(
      "• High/Low ka alag flag word saaf nahi dikha — kripya har value ko uske saath likhi reference range se mila kar dekhein."
    );
  }

  parts.push(
    "Aap is lab report se jude sawaal poochh sakti ho. Agar koi cheez lab report mein nahi hoti, to main saaf bata dunga ki ye lab report hai aur ismein ye specify nahi ho sakta."
  );
  parts.push(
    "Note: Ye sirf report samajhne ke madad ke liye hai. Koi bhi medical faisla ya ilaaj doctor se salaah karke hi lein."
  );

  return parts.join("\n\n");
}

function isOutOfScopeForLabReport(qLower) {
  // Prescription / medicine dosage & timing questions are not part of a lab report
  return /\b(kab leni|kab lena|kitni leni|kitna lena|dose|dosage|goli|tablet|capsule|syrup|khali pet|khane ke baad|khane se pehle|before meal|after meal|1-0-1|1-1-1|0-0-1|bhool gaye|missed dose|dawai|medicine)\b/i.test(
    qLower
  );
}

function answerLabQuestion(question, text, history = []) {
  const q = String(question || "").trim();
  const qLower = q.toLowerCase();
  const clean = String(text || "").trim();

  if (!clean) {
    return "Abhi koi extracted lab report text nahi hai. Pehle photo upload karke text extract karein.";
  }

  const lines = parseLines(clean);

  // If user asks prescription/medicine timing/dose on a lab report
  if (isOutOfScopeForLabReport(qLower)) {
    return `Ye ek lab report hai, ismein ye specify nahi ho sakta (jaise dawai, dose, ya khane ka time/schedule).\n\nLab report mein sirf jaanch ke tests, values, units, aur reference ranges hoti hain. Aap is report ke test values ya numbers ke baare mein sawaal poochh sakti ho.`;
  }

  // Greetings
  if (
    /^(hi+|hello+|hey+|namaste|ok|okay|thanks|thank you|shukriya|theek hai|thik hai|acha|achha|samajh gaya|samajh gayi)\b/i.test(
      qLower
    ) &&
    qLower.length <= 30
  ) {
    return "Bilkul! Is lab report ke tests, values, ya numbers ke baare mein jo bhi poochhna ho, aaram se poochho.";
  }

  // Follow-up
  if (/\b(aur batao|detail|more|explain more|matlab|kya matlab)\b/i.test(qLower) && qLower.length <= 40) {
    const lastUser = [...history].reverse().find((m) => m.role === "user" && m.text !== q);
    if (lastUser) {
      return answerLabQuestion(lastUser.text, clean, []);
    }
    return buildLabReportSummary(clean);
  }

  // Overview / What is in lab report
  if (/\b(kya hai|is report|report mein|summary|samjhao|explain|overview|what is this)\b/i.test(qLower)) {
    return buildLabReportSummary(clean);
  }

  // High / Low / Abnormal
  if (/\b(high|low|zyada|kam|abnormal|normal|range|borderline|flag|kharab)\b/i.test(qLower)) {
    const flagged = findFlaggedLines(lines);
    const tests = findTestLines(lines);
    const chosen = flagged.length > 0 ? flagged : tests;
    if (chosen.length > 0) {
      return `Lab report mein values aur range se judi lines:\n• ${chosen
        .slice(0, 10)
        .join(
          "\n• "
        )}\n\nHar value ko report mein chhapi reference range se zaroor milayein aur doctor se discuss karein.`;
    }
    return "Extracted text mein high/low ya reference range ki alag line saaf nahi mili. Kripya upar text box check karein ya original report se milayein.";
  }

  // Reference range meaning
  if (/\b(reference range|ref range|normal range|range ka matlab)\b/i.test(qLower)) {
    return "Reference range ek aam/expected limit hoti hai jo lab report par chhapi hoti hai. Lekin har lab ka method, age, aur gender ke hisaab se thoda farak ho sakta hai — isliye iska final matlab doctor hi samjha sakte hain.";
  }

  // Questions for doctor
  if (/\b(doctor se|doc se|kya pooch|kya puch|sawaal|question|consult)\b/i.test(qLower)) {
    return "Is lab report ko lekar doctor se poochhne ke liye sawaal:\n1. Kaun-kaun se test results normal range se bahar hain aur unka kya matlab hai?\n2. Kya kisi test ko dobara karwane ki zaroorat hai?\n3. Kya lifestyle/diet mein koi badlav chahiye?\n4. Agla checkup kab karwana chahiye?";
  }

  // Specific test or keyword match in lab report lines
  const words = qLower
    .replace(/[^a-z0-9\u0900-\u097f.%/-]+/gi, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2);

  const relevant = lines.filter((line) =>
    words.some((w) => line.toLowerCase().includes(w))
  );

  if (relevant.length > 0) {
    return `"${q}" ke hisaab se lab report mein ye lines mili hain:\n• ${relevant
      .slice(0, 8)
      .join(
        "\n• "
      )}\n\nAgar OCR mein koi number ya unit galat aaya ho to upar text box mein edit karke dobara poochh sakti ho. Final samajh doctor se confirm karein.`;
  }

  return `"${q}" — is sawaal ka zikr is lab report ke extracted text mein nahi mila.\n\nAgar ye cheez is report mein nahi hai ya report se bahar ki hai, to ye lab report hai aur ismein ye specify nahi ho sakta. Aap report mein maujood test names, values, ya numbers ke baare mein poochh sakti ho.`;
}

export default function LabReportAskAi({ reportText = "" }) {
  const { language, t } = useLanguage();
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [translationError, setTranslationError] = useState("");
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
    const trimmed = String(reportText || "").trim();
    if (!trimmed) {
      setMessages([]);
      return;
    }

    setMessages([
      {
        id: "lab-auto-explain",
        role: "ai",
        text: buildLabReportSummary(trimmed),
        sourceText: buildLabReportSummary(trimmed),
        sourceLanguage: language === "hi-IN" ? "en-IN" : "hi-IN",
      },
    ]);
  }, [reportText]);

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
      setTranslationError("");
    }).catch(() => {
      if (active) setTranslationError(t("Could not reach the translation service. The original text is shown."));
    });
    return () => { active = false; };
  }, [language, messages, t]);

  if (!String(reportText || "").trim()) {
    return null;
  }

  const handleAsk = async (promptText) => {
    const finalQ = String(promptText ?? question).trim();
    if (!finalQ || loading) return;

    const userMsg = {
      id: `lu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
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
      const res = await fetch("/api/lab-report/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: finalQ,
          reportText,
          history: nextHistory.slice(-12),
          language,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data?.answer) {
          setMessages((prev) => [
            ...prev,
            {
              id: `la-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              role: "ai",
              text: String(data.answer),
              sourceText: String(data.answer),
              sourceLanguage: language,
            },
          ]);
          return;
        }
      }
    } catch {
      // Backend offline/502 ho to local lab report engine chalega
    } finally {
      setLoading(false);
    }

    const localAnswer = answerLabQuestion(finalQ, reportText, nextHistory);
    setMessages((prev) => [
      ...prev,
      {
        id: `la-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: "ai",
        text: localAnswer,
        sourceText: localAnswer,
        sourceLanguage: language === "hi-IN" ? "en-IN" : "hi-IN",
      },
    ]);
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
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <h3 style={{ margin: 0, fontSize: 17, color: "#0f172a" }}>{t("Ask AI — Lab Report Guide")}</h3>
        <span style={{ fontSize: 12, color: "#0f766e", fontWeight: 600 }}>{t("Lab report Q&A")}</span>
      </div>

      <p style={{ margin: "6px 0 12px", fontSize: 13, color: "#475569" }}>
        {t("Ask questions about the tests, values, and numbers in this lab report.")}
      </p>

      {translationError && <p role="status">{translationError}</p>}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
        {visibleQuestions.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => void handleAsk(q)}
            disabled={loading}
            style={{
              padding: "6px 12px",
              borderRadius: 999,
              border: "1px solid #0d9488",
              background: "#ffffff",
              color: "#0f766e",
              fontSize: 12,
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
          maxHeight: 360,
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
        {loading && <div style={{ fontSize: 12, color: "#64748b" }}>{t("Checking the report…")}</div>}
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
          placeholder={t("Ask a question about this lab report…")}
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
