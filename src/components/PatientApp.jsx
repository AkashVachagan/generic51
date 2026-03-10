import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation, Routes, Route, Navigate, useParams } from "react-router-dom";
import { useData } from "../CareAgent_Combined";
import { pt } from '../styles/patientStyles'
import { C } from '../styles/homeStyles.jsx'
import { d } from '../styles/doctorStyles.jsx';
import PtOverview from "./PtOverview.jsx";
import PtTests from "./PtTests.jsx";
import PtAppointments from "./PtAppointments.jsx";
import PtMessages from "./PtMessages.jsx";
import PtProfile from "./PtProfile.jsx";

import { CSS } from '../styles/css.jsx';
import SOSMapModal from "./SOSMapModal.jsx";
import PulseRing from "./PulseRing.jsx";

export default function PatientApp({ patient: p, onLogout }) {
  const SvgBackground = () => (
    <svg
      style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 0, pointerEvents: 'none' }}
      preserveAspectRatio="xMidYMid slice"
      viewBox="0 0 1440 900"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="gradOrangeTop" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FF3b30" />
          <stop offset="100%" stopColor="#FF9500" />
        </linearGradient>
        <linearGradient id="gradOrangeBot" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FF9500" />
          <stop offset="100%" stopColor="#FF3B30" />
        </linearGradient>
      </defs>

      <rect width="1440" height="900" fill="#ffffff" />

      <path fill="#F4F6F9" d="M0,900 L0,700 C400,600 500,800 900,600 C1200,450 1350,550 1440,450 L1440,900 Z" />
      <path fill="#EAECEF" d="M0,900 L0,750 C300,700 400,850 800,750 C1100,650 1300,800 1440,700 L1440,900 Z" opacity="0.6" />

      <path fill="#2E557A" d="M600,0 C800,250 1100,150 1440,300 L1440,0 Z" />

      <path fill="url(#gradOrangeTop)" d="M0,0 L600,0 C500,150 600,250 400,350 C250,425 250,550 0,550 Z" />
      <path fill="#FF3B30" opacity="0.8" d="M0,0 L450,0 C350,150 400,250 250,350 C100,450 100,500 0,400 Z" />

      <path fill="url(#gradOrangeBot)" d="M800,900 C900,750 1000,850 1150,650 C1250,500 1350,450 1440,550 L1440,900 Z" />

      <rect x="-30" y="650" width="230" height="70" rx="35" fill="#297FC6" />
    </svg>
  );

  const { getRiskTier, CARE_PROTOCOLS, PHYSICIANS, OUTREACH_MSGS, APPOINTMENTS, TEST_HISTORY, STATUS_MAP, updatePatientSOS } = useData();
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();

  const [msgs, setMsgs] = useState(OUTREACH_MSGS[p.patient_id] || []);

  const sosData = p.sos_active ? {
    active: true,
    representative: p.sos_representative || {
      name: "Dr. Arjun",
      phone: "+91 98840 12345",
      eta: "12 mins",
      distance: "4.2 km"
    }
  } : null;

  const triggerSOS = async () => {
    const isActivating = !p.sos_active;

    // Simple confirmation
    if (isActivating && !window.confirm("Are you sure you want to send an SOS signal to the hospital?")) {
      return;
    }

    try {
      updatePatientSOS(p.patient_id, isActivating);
    } catch (err) {
      console.error(err);
      alert("Error sending SOS.");
    }
  };

  useEffect(() => {
    setMsgs(OUTREACH_MSGS[p.patient_id] || []);
  }, [p.patient_id, OUTREACH_MSGS]);

  const pathParts = location.pathname.split('/');
  const tab = pathParts[pathParts.indexOf(id) + 1] || "overview";
  const risk = getRiskTier(p);
  const proto = CARE_PROTOCOLS.find(c => c.diagnosis_name === p.diagnosis);
  const doc = PHYSICIANS.find(ph => ph.physician_id === p.physician_id);
  const appts = APPOINTMENTS[p.patient_id] || [];
  const hist = TEST_HISTORY[p.patient_id] || [];
  const isUrgent = p.status === "escalated";
  const isOverdue = p.overdue_days > 0 && p.status !== "closed";

  const TABS = [
    { id: "overview", label: "Overview" },
    { id: "tests", label: "Test History" },
    { id: "appointments", label: "Appointments" },
    { id: "messages", label: `Messages${msgs.length ? ` (${msgs.length})` : ""}` },
    { id: "profile", label: "My Profile" },
  ];

  return (
    <div style={pt.root}>
      <SvgBackground />
      <div style={{ ...pt.appContainer, zIndex: 1, position: 'relative' }}>
        <style>{CSS}</style>
        <header style={pt.topbar}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={d.logoMark}><span style={{ fontSize: 18, color: "#fff" }}></span></div>
            <div>
              <span style={{ fontSize: 16, fontWeight: 600, color: C.textTitle, letterSpacing: "-0.5px" }}>CareAgent</span>
              <span style={{ fontSize: 13, color: C.textMuted, margin: "0 10px" }}>/</span>
              <span style={{ fontSize: 13, color: C.textMuted, fontWeight: 500 }}>Patient Portal</span>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 15, fontWeight: 600, color: C.textTitle }}>{p.patient_name}</div>
              <div style={{ fontSize: 12, color: C.textMuted, letterSpacing: 0.5, fontWeight: 400 }}>#{String(p.patient_id).padStart(4, "0")} · {p.diagnosis}</div>
            </div>
            <span style={{ fontSize: 11, padding: "4px 10px", border: `1px solid ${isUrgent ? C.red : isOverdue ? "#FF9500" : C.border}`, color: isUrgent ? C.red : isOverdue ? "#FF9500" : C.textMuted, borderRadius: 8, letterSpacing: 0.5, fontWeight: 500 }}>{STATUS_MAP[p.status]}</span>

            <button
              onClick={triggerSOS}
              style={{
                fontSize: 13,
                padding: "8px 20px",
                background: sosData?.active ? "#fff" : C.red,
                color: sosData?.active ? C.red : "#fff",
                border: sosData?.active ? `2px solid ${C.red}` : "none",
                cursor: "pointer",
                borderRadius: 12,
                fontWeight: 700,
                boxShadow: sosData?.active ? "none" : "0 4px 12px rgba(255,59,48,0.3)",
                display: "flex",
                alignItems: "center",
                gap: 8,
                transition: "all 0.3s ease",
                animation: sosData?.active ? "pulse-red 2s infinite" : "none"
              }}
            >
              <span style={{ fontSize: 16 }}>🆘</span>
              {sosData?.active ? "CANCEL SOS" : "SOS"}
            </button>

            <button onClick={onLogout} style={{ fontSize: 13, padding: "8px 16px", border: `1px solid ${C.border}`, background: "rgba(255,255,255,0.5)", cursor: "pointer", color: C.textTitle, borderRadius: 10, fontWeight: 500, transition: "all 0.2s" }}>Sign Out</button>
          </div>
        </header>

        <style>{`
          @keyframes pulse-red {
            0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(255, 59, 48, 0.4); }
            70% { transform: scale(1.05); box-shadow: 0 0 0 10px rgba(255, 59, 48, 0); }
            100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(255, 59, 48, 0); }
          }
        `}</style>

        {isUrgent && (
          <div style={{ background: C.redDim, borderBottom: `1px solid ${C.red}40`, color: C.red, padding: "10px 28px", display: "flex", alignItems: "center", gap: 14 }} className="fadeSlide">
            <span style={{ fontSize: 16, fontWeight: 700 }}>!</span>
            <span style={{ fontSize: 11, lineHeight: 1.5, flex: 1 }}>Action required — Your {p.last_test} result of <strong>{p.last_value} {proto?.unit}</strong> is critically above the safe range. Contact {doc?.physician_name} immediately.</span>
            <span style={{ fontSize: 11, fontWeight: 700 }}>{doc?.phone}</span>
          </div>
        )}

        {msgs.some(m => m.msg.includes("Next of Kin") && m.type === "urgent") && (
          <div style={{ background: "rgba(255, 149, 0, 0.1)", borderBottom: `1px solid ${C.orange}40`, color: C.orange, padding: "10px 28px", display: "flex", alignItems: "center", gap: 14 }} className="fadeSlide">
            <span style={{ fontSize: 16 }}>🔔</span>
            <span style={{ fontSize: 11, lineHeight: 1.5, flex: 1 }}>
              Your physician has sent an alert to your Next of Kin due to multiple missed appointments. Please review your messages and contact the clinic.
            </span>
            <button onClick={() => navigate(`/patient/${id}/messages`)} style={{ background: C.orange, border: "none", color: "#fff", padding: "4px 12px", borderRadius: 6, fontSize: 10, fontWeight: 700, cursor: "pointer" }}>View Message</button>
          </div>
        )}

        <nav style={{ background: "rgba(255,255,255,0.5)", borderBottom: `1px solid ${C.border}`, padding: "12px 32px", display: "flex", alignItems: "center", gap: 8, backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)" }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => navigate(`/patient/${id}/${t.id}`)} style={{ padding: "8px 16px", borderRadius: 20, border: "none", background: tab === t.id ? "#fff" : "transparent", fontSize: 13, cursor: "pointer", color: tab === t.id ? C.textTitle : C.textMuted, transition: "all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)", fontWeight: tab === t.id ? 600 : 500, boxShadow: tab === t.id ? "0 2px 8px rgba(0,0,0,0.06), 0 0 0 1px rgba(0,0,0,0.04)" : "none", transform: tab === t.id ? "translateY(-1px)" : "translateY(0)" }}>
              {t.label}
            </button>
          ))}
          <div style={{ flex: 1 }} />
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginRight: 20 }}>
            <PulseRing color={"#2ecc71"} size={6} />
            <span style={{ fontSize: 11, color: "#2ecc71", fontWeight: 700, letterSpacing: 0.5 }}>
              HOSPITAL TERMINAL LINKED
            </span>
          </div>
          <div style={{ fontSize: 12, color: C.textMuted, letterSpacing: 0.5, fontWeight: 500 }}>Kathir Memorial · Chennai</div>
        </nav>

        <div style={{ flex: 1, padding: "32px 40px", maxWidth: 1200, width: "100%", margin: "0 auto", overflowY: "auto" }} className="fadeIn" key={tab}>
          <Routes>
            <Route path="overview" element={<PtOverview p={p} proto={proto} doc={doc} hist={hist} msgs={msgs} />} />
            <Route path="tests" element={<PtTests p={p} proto={proto} hist={hist} />} />
            <Route path="appointments" element={<PtAppointments p={p} appts={appts} doc={doc} proto={proto} />} />
            <Route path="messages" element={<PtMessages p={p} msgs={msgs} />} />
            <Route path="profile" element={<PtProfile p={p} doc={doc} proto={proto} />} />
            <Route path="/" element={<Navigate to={`/patient/${id}/overview`} replace />} />
          </Routes>
        </div>



        <SOSMapModal sosData={sosData} onCancel={triggerSOS} />

      </div>
    </div>
  );
}
