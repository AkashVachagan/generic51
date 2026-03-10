import React, { useState, createContext, useContext } from "react";
import { Routes, Route, useNavigate, useParams } from "react-router-dom";
import HomePage from './components/HomePage.jsx';
import DoctorApp from './components/DoctorApp.jsx';
import PatientApp from './components/PatientApp.jsx';
import { C } from './styles/homeStyles.jsx'
import {
  appointments as initialAppointments,
  care_protocols as initialProtocols,
  outreach_msgs as initialOutreachMsgs,
  outreach_responses as initialOutreachResponses,
  patients as initialPatients,
  physicians as initialPhysicians,
  test_history as initialTestHistory,
  users as initialUsers
} from './data/index.js';

export const DataContext = createContext(null);
export const useData = () => useContext(DataContext);

export const getRiskColor = (tier) => ({
  critical: C.red, high: C.orange, moderate: C.green, low: C.blue,
}[tier] || C.blue);

export const getStatusBadge = (status) => ({
  overdue: { label: "Overdue", bg: "rgba(255, 59, 48, 0.1)", color: C.red },
  escalated: { label: "Escalated", bg: "rgba(255, 59, 48, 0.1)", color: C.red },
  pending: { label: "Pending", bg: "rgba(255, 149, 0, 0.1)", color: "#FF9500" },
  responded: { label: "Responded", bg: "rgba(52, 199, 89, 0.1)", color: "#34C759" },
  closed: { label: "Closed", bg: "rgba(0, 113, 227, 0.1)", color: C.blue },
}[status] || { label: status, bg: "#f0f0f0", color: "#888" });

export const getChannelIcon = (ch) => ({ WhatsApp: "WA", SMS: "SMS", Call: "TEL", Email: "EML" }[ch] || "MSG");
export const diagIcon = (d) => ({ Diabetes: "DM", CKD: "CKD", Hypertension: "HTN", Hypothyroidism: "HYP" }[d] || "MED");
export const DIAG_ABBR = { Diabetes: "DM", CKD: "CKD", Hypertension: "HTN", Hypothyroidism: "HYPO" };
export const STATUS_MAP = { overdue: "OVERDUE", escalated: "ESCALATED", pending: "PENDING", responded: "RESPONDED", closed: "UP TO DATE" };

export const DataProvider = ({ children }) => {
  const [patients, setPatients] = useState(initialPatients);
  const [outreachMsgs, setOutreachMsgs] = useState(initialOutreachMsgs);
  const [users, setUsers] = useState(initialUsers);

  const getRiskTier = (p) => {
    const proto = initialProtocols.find(c => c.diagnosis_name === p.diagnosis);
    if (!proto) return "low";
    if (p.overdue_days > 120 || p.last_value >= proto.critical_threshold * 1.2) return "critical";
    if (p.overdue_days > 60 || p.last_value >= proto.critical_threshold) return "high";
    return "moderate";
  };

  const updatePatientSOS = (patient_id, active) => {
    setPatients(prev => prev.map(p => {
      if (p.patient_id === parseInt(patient_id)) {
        if (active) {
          return {
            ...p,
            sos_active: true,
            sos_location: { lat: 12.9716, lng: 80.2452 },
            sos_representative: {
              name: "Dr. Arjun",
              phone: "+91 98840 12345",
              eta: "12 mins",
              distance: "4.2 km"
            }
          };
        } else {
          const newP = { ...p, sos_active: false };
          delete newP.sos_location;
          delete newP.sos_representative;
          return newP;
        }
      }
      return p;
    }));
  };

  const addOutreachMessage = (patient_id, message, type = "urgent") => {
    setOutreachMsgs(prev => {
      const msgs = prev[patient_id] || [];
      const newMsg = { date: new Date().toISOString().slice(0, 10), msg: message, type };
      return { ...prev, [patient_id]: [newMsg, ...msgs] };
    });
  };

  const notifyNok = (patient_id) => {
    setPatients(prev => prev.map(p => {
      if (p.patient_id === parseInt(patient_id)) {
        const newMsg = {
          date: new Date().toISOString().slice(0, 10),
          msg: `ALERT: Your doctor has notified your Next of Kin (${p.next_of_kin?.name || 'Contact'}) about your missed appointments. Please contact us immediately.`,
          type: "urgent"
        };
        setOutreachMsgs(prevMsgs => {
          const m = prevMsgs[patient_id] || [];
          return { ...prevMsgs, [patient_id]: [newMsg, ...m] };
        });
        return { ...p, nok_notified: true };
      }
      return p;
    }));
  };

  const updatePatientStatus = (patient_id, updateFields) => {
    setPatients(prev => prev.map(p => p.patient_id === parseInt(patient_id) ? { ...p, ...updateFields } : p));
  };

  const value = {
    PATIENTS: patients,
    PHYSICIANS: initialPhysicians,
    CARE_PROTOCOLS: initialProtocols,
    APPOINTMENTS: initialAppointments,
    TEST_HISTORY: initialTestHistory,
    OUTREACH_MSGS: outreachMsgs,
    OUTREACH_RESPONSES: initialOutreachResponses,
    USERS: users,
    getRiskTier, getRiskColor, getStatusBadge, getChannelIcon, diagIcon, DIAG_ABBR, STATUS_MAP,
    updatePatientSOS, addOutreachMessage, notifyNok, updatePatientStatus, setUsers
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};

function DoctorRouteWrapper() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { PHYSICIANS } = useData();
  const doctor = PHYSICIANS.find(p => p.physician_id === parseInt(id));
  if (!doctor) return <div>Doctor not found</div>;
  return <DoctorApp doctor={doctor} onLogout={() => navigate("/")} />;
}

function PatientRouteWrapper() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { PATIENTS } = useData();
  const patient = PATIENTS.find(p => p.patient_id === parseInt(id));
  if (!patient) return <div>Patient not found</div>;
  return <PatientApp patient={patient} onLogout={() => navigate("/")} />;
}

export default function CareAgent() {
  const navigate = useNavigate();

  return (
    <DataProvider>
      <Routes>
        <Route path="/" element={
          <HomePage
            onDoctor={(id) => navigate(`/doctor/${id}/dashboard`)}
            onPatient={(id) => navigate(`/patient/${id}/overview`)}
          />
        } />
        <Route path="/doctor/:id/*" element={<DoctorRouteWrapper />} />
        <Route path="/patient/:id/*" element={<PatientRouteWrapper />} />
      </Routes>
    </DataProvider>
  );
}
