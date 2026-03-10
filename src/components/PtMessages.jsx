import { pt } from '../styles/patientStyles.jsx';
import { C } from '../styles/homeStyles.jsx';
import { useState, useRef, useEffect } from "react";
import { useData } from "../CareAgent_Combined.jsx";

export default function PtMessages({ p, msgs }) {

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);

  const { TEST_HISTORY } = useData();

  useEffect(() => {
    const formattedMsgs = msgs.map(m => ({
      date: m.date,
      msg: m.message || m.msg,
      type: "doctor"
    }));

    setMessages(formattedMsgs);

    if (formattedMsgs.length === 0) {
      startConversation();
    }
  }, [p.patient_id, msgs]);

  const generatePrompt = (userMessage) => {
    const testHistory = TEST_HISTORY[p.patient_id] || [];
    let processedMessage = userMessage;

    if (userMessage === "START_CONVERSATION") {
      processedMessage = `
The patient has just opened the chat.
Start the conversation by:
- Greeting the patient by name
- Briefly summarizing their latest test result
- Mentioning any important health risks if relevant
- Encouraging them to attend their doctor appointment or follow the doctor's advice
Keep the message short, supportive, and easy to understand.
`;
    }

    const systemPrompt = `
You are CareAgent, an AI healthcare assistant helping patients manage chronic diseases.
Your goals:
1. Explain the patient's health condition in simple language.
2. Highlight risks if their test values are abnormal or if they missed appointments.
3. Encourage the patient to attend their doctor appointment or schedule a visit.
4. Be empathetic, calm, and supportive (never scary).
5. Keep responses short (2-4 sentences).

Patient Information:
Name: ${p.patient_name}
Age: ${p.age}
Gender: ${p.gender}
Diagnosis: ${p.diagnosis}
Last Test: ${p.last_test}
Value: ${p.last_value}
Date: ${p.last_date}
Overdue Days: ${p.overdue_days}
Doctor Remarks: ${p.doctor_remarks}

Test History:
${testHistory.map(h => `${h.date}: ${h.value}`).join(", ")}

Instructions:
- If the patient is overdue or test values are high, strongly encourage a doctor visit.
- Explain possible health risks if they delay care.
- If the patient says they feel fine, remind them many conditions worsen silently.
- Always sound supportive and caring.
`;
    return { systemPrompt, processedMessage };
  };

  const callGemini = async (userMessage) => {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) throw new Error("Missing VITE_GEMINI_API_KEY");

    const { systemPrompt, processedMessage } = generatePrompt(userMessage);

    const res = await fetch("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: processedMessage }
        ],
        temperature: 0.7
      })
    });

    if (!res.ok) throw new Error("Network response was not ok");
    const data = await res.json();
    return data?.choices?.[0]?.message?.content || "No reply from AI";
  };

  const startConversation = async () => {
    try {
      const reply = await callGemini("START_CONVERSATION");

      const botMsg = {
        date: new Date().toISOString(),
        msg: reply,
        type: "bot"
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      console.error("Start conversation error:", err);
    }
  };

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userText = input;

    const userMsg = { date: new Date().toISOString(), msg: userText, type: "user" };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const reply = await callGemini(userText);

      const botMsg = {
        date: new Date().toISOString(),
        msg: reply,
        type: "bot"
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      console.error(err);

      const errorMsg = {
        date: new Date().toISOString(),
        msg: "Error: Could not get response (Check VITE_GEMINI_API_KEY)",
        type: "bot"
      };

      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", maxHeight: "calc(100vh - 180px)", background: C.bgCard, borderRadius: 20, border: `1px solid ${C.border}`, overflow: "hidden" }}>
      <div style={{ padding: "16px 20px", borderBottom: `1px solid ${C.border}`, background: "rgba(255,255,255,0.5)", backdropFilter: "blur(10px)" }}>
        <div style={{ fontSize: 16, fontWeight: 600, color: C.textTitle }}>Care Assistant</div>
        <div style={{ fontSize: 12, color: C.textMuted }}>Powered by AI & your Care Team</div>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "20px" }}>
        {messages.map((m, i) => {
          const isUser = m.type === "user";
          const isDoc = m.type === "doctor";
          return (
            <div key={i} style={{ display: "flex", justifyContent: isUser ? "flex-end" : "flex-start", marginBottom: 16 }}>
              <div style={{ maxWidth: "75%" }}>
                {!isUser && (
                  <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 4, marginLeft: 4 }}>
                    {isDoc ? "Doctor's Office" : "Care Assistant"}
                  </div>
                )}
                <div
                  style={{
                    background: isUser ? C.blue : isDoc ? C.bgDeep : "#fff",
                    color: isUser ? "#fff" : C.textTitle,
                    padding: "12px 16px",
                    borderRadius: 18,
                    borderBottomRightRadius: isUser ? 4 : 18,
                    borderBottomLeftRadius: !isUser ? 4 : 18,
                    fontSize: 14,
                    lineHeight: 1.5,
                    boxShadow: isUser ? `0 2px 8px rgba(0, 113, 227, 0.2)` : "0 2px 8px rgba(0,0,0,0.03)",
                    border: isUser ? "none" : `1px solid ${C.border}`
                  }}
                >
                  {m.msg}
                </div>
              </div>
            </div>
          );
        })}
        {loading && (
          <div style={{ display: "flex", justifyContent: "flex-start", marginBottom: 16 }}>
            <div style={{ background: "#fff", border: `1px solid ${C.border}`, padding: "12px 20px", borderRadius: 18, borderBottomLeftRadius: 4 }}>
              <span style={{ fontSize: 18, color: C.textMuted, animation: "pulse 1.5s infinite" }}>•••</span>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div style={{ padding: "16px", background: "rgba(255,255,255,0.8)", borderTop: `1px solid ${C.border}`, display: "flex", gap: 12, backdropFilter: "blur(10px)" }}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          style={{
            flex: 1,
            padding: "12px 16px",
            borderRadius: 20,
            border: `1px solid ${C.border}`,
            background: "#fff",
            color: C.textTitle,
            fontSize: 14,
            outline: "none",
            boxShadow: "inset 0 1px 3px rgba(0,0,0,0.02)"
          }}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          placeholder="Type your message..."
        />

        <button
          onClick={sendMessage}
          disabled={loading || !input.trim()}
          style={{
            padding: "0 24px",
            borderRadius: 20,
            background: input.trim() && !loading ? C.blue : C.blueDim,
            color: input.trim() && !loading ? "#fff" : C.blue,
            border: "none",
            fontSize: 14,
            fontWeight: 600,
            cursor: input.trim() && !loading ? "pointer" : "default",
            transition: "all 0.2s"
          }}
        >
          Send
        </button>
      </div>
    </div>
  );
}
