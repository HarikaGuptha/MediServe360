import axios from "axios";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import TopNavbar from "../common/TopNavbar";

const BASE = "http://localhost:9002";

// Status config
const STATUS = {
  COMPLETED:   { badge: "bg-success",          dot: "#10b981" },
  BOOKED:      { badge: "bg-primary",           dot: "#3b82f6" },
  PENDING:     { badge: "bg-warning text-dark", dot: "#f59e0b" },
  RESCHEDULED: { badge: "bg-info text-dark",    dot: "#6366f1" },
  CANCELLED:   { badge: "bg-danger",            dot: "#ef4444" },
};

//Reusable UI pieces

function Badge({ status }) {
  return (
    <span className={`badge ${STATUS[status]?.badge || "bg-secondary"}`}
      style={{ fontSize: 11, padding: "4px 10px", borderRadius: 20, fontWeight: 600 }}>
      {status}
    </span>
  );
}

function Field({ label, value }) {
  return (
    <div className="bg-body-secondary rounded-3 p-3">
      <p className="text-muted mb-1" style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: 0.5 }}>{label}</p>
      <p className="fw-medium mb-0" style={{ fontSize: 14 }}>{value ?? "—"}</p>
    </div>
  );
}

function Dialog({ title, onClose, children, wide = false }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 2000,
      display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div className="bg-body rounded-4 shadow-lg w-100" style={{ maxWidth: wide ? 640 : 560, maxHeight: "88vh", overflowY: "auto" }}>
        <div className="bg-body d-flex align-items-center justify-content-between px-4 py-3 border-bottom sticky-top">
          <h6 className="fw-bold mb-0">{title}</h6>
          <button onClick={onClose} className="btn-close" />
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}

function Toast({ toasts }) {
  const style = {
    success: { icon: "bi-check-circle-fill", color: "#10b981", bg: "#d1fae5" },
    error:   { icon: "bi-x-circle-fill",     color: "#ef4444", bg: "#fee2e2" },
    info:    { icon: "bi-info-circle-fill",   color: "#3b82f6", bg: "#dbeafe" },
  };
  return (
    <div style={{ position: "fixed", bottom: 24, right: 24, zIndex: 9999, display: "flex", flexDirection: "column", gap: 8, pointerEvents: "none" }}>
      {toasts.map(t => {
        const s = style[t.type] || style.info;
        return (
          <div key={t.id} style={{ background: s.bg, borderRadius: 10, padding: "12px 16px",
            display: "flex", alignItems: "center", gap: 10, minWidth: 260, maxWidth: 340,
            boxShadow: "0 4px 16px rgba(0,0,0,0.1)", animation: "toastIn 0.2s ease" }}>
            <i className={`bi ${s.icon}`} style={{ color: s.color, fontSize: 15, flexShrink: 0 }} />
            <span style={{ fontSize: 13, color: "#1e293b", fontWeight: 500 }}>{t.message}</span>
          </div>
        );
      })}
      <style>{`@keyframes toastIn { from { opacity:0; transform:translateX(16px) } to { opacity:1; transform:translateX(0) } }`}</style>
    </div>
  );
}

//Main dashboard

export default function DoctorDD() {
  const navigate = useNavigate();
  const token    = localStorage.getItem("token");
  const email    = localStorage.getItem("email");
  const headers  = { Authorization: "Bearer " + token };

  // Core data
  const [doctor,       setDoctor]       = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading,      setLoading]      = useState(true);

  // Table UI
  const [tab,          setTab]          = useState("all");
  const [filterName,   setFilterName]   = useState("");
  const [filterDate,   setFilterDate]   = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  // Modals
  const [profileModal, setProfileModal] = useState(false);
  const [editModal,    setEditModal]    = useState(false);
  const [recordModal,  setRecordModal]  = useState(null); // holds appointment
  const [notesModal,   setNotesModal]   = useState(null); // holds { patient, notes }
  const [manageModal,  setManageModal]  = useState(null); // holds appointment

  // Profile edit
  const [editForm,   setEditForm]   = useState({});
  const [editSaving, setEditSaving] = useState(false);
  const [editError,  setEditError]  = useState("");

  // Notes
  const [newNote,     setNewNote]     = useState("");
  const [editingNote, setEditingNote] = useState(null);
  const [noteBusy,    setNoteBusy]    = useState(false);

  // Manage appointment
  const [newStatus,   setNewStatus]   = useState("");
  const [reason,      setReason]      = useState("");
  const [reDate,      setReDate]      = useState("");
  const [reTime,      setReTime]      = useState("");
  const [saving,      setSaving]      = useState(false);

  // Vitals
  const [vitals, setVitals] = useState(null);

  // Toasts
  const [toasts, setToasts] = useState([]);
  function toast(message, type = "success") {
    const id = Date.now();
    setToasts(p => [...p, { id, message, type }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 3000);
  }

  //Load doctor + appointments
  useEffect(() => {
    if (!email) { setLoading(false); return; }
    axios.get(`${BASE}/api/doctor/by-email?email=${encodeURIComponent(email)}`, { headers })
      .then(res => {
        const d = res.data;
        if (!d.department || !d.availabilitySchedule) {
          navigate("/complete-profile");
          return;
        }
        setDoctor(d);
        setEditForm({ id: d.id, name: d.name || "", department: d.department || "",
          availabilitySchedule: d.availabilitySchedule || "", email: d.email || "" });
        return axios.get(`${BASE}/api/appointment/doctor/${d.id}`, { headers });
      })
      .then(res => { if (res) setAppointments(res.data || []); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Computed lists
  const today    = new Date().toISOString().split("T")[0];
  const todayList    = appointments.filter(a => a.date === today);
  const upcomingList = appointments.filter(a => a.date > today).sort((a, b) => a.date.localeCompare(b.date));
  const reschedList  = appointments.filter(a => a.status === "RESCHEDULED");
  const completedList = appointments.filter(a => a.status === "COMPLETED");
  const breakdown    = appointments.reduce((acc, a) => { acc[a.status] = (acc[a.status] || 0) + 1; return acc; }, {});

  const tabMap  = { today: todayList, upcoming: upcomingList, rescheduled: reschedList, all: appointments };
  const rows    = (tabMap[tab] || []).filter(a =>
    (!filterName   || a.patient?.patientName?.toLowerCase().includes(filterName.toLowerCase())) &&
    (!filterDate   || a.date === filterDate) &&
    (!filterStatus || a.status === filterStatus));

  //Notes actions
  function loadNotes(appt) {
    setNotesModal({ patient: appt.patient, notes: null });
    setNewNote(""); setEditingNote(null);
    axios.get(`${BASE}/api/medical-notes/patient/${appt.patient.patientId}`, { headers })
      .then(res => setNotesModal(p => ({ ...p, notes: res.data })))
      .catch(() => setNotesModal(p => ({ ...p, notes: [] })));
  }
  function refreshNotes(pid) {
    axios.get(`${BASE}/api/medical-notes/patient/${pid}`, { headers })
      .then(res => setNotesModal(p => ({ ...p, notes: res.data }))).catch(console.error);
  }
  function addNote() {
    if (!newNote.trim() || !doctor) return;
    setNoteBusy(true);
    axios.post(`${BASE}/api/medical-notes/add`,
      { patientId: notesModal.patient.patientId, doctorId: doctor.id, note: newNote.trim() }, { headers })
      .then(() => { refreshNotes(notesModal.patient.patientId); setNewNote(""); toast("Note saved"); })
      .catch(() => toast("Could not save note", "error"))
      .finally(() => setNoteBusy(false));
  }
  function updateNote() {
    if (!editingNote?.text?.trim()) return;
    setNoteBusy(true);
    axios.put(`${BASE}/api/medical-notes/update/${editingNote.noteId}`,
      { note: editingNote.text.trim() }, { headers })
      .then(() => { refreshNotes(notesModal.patient.patientId); setEditingNote(null); toast("Note updated"); })
      .catch(() => toast("Could not update note", "error"))
      .finally(() => setNoteBusy(false));
  }
  function removeNote(noteId) {
    if (!window.confirm("Delete this note?")) return;
    axios.delete(`${BASE}/api/medical-notes/delete/${noteId}`, { headers })
      .then(() => { refreshNotes(notesModal.patient.patientId); toast("Note deleted", "info"); })
      .catch(() => toast("Could not delete note", "error"));
  }


  // Check if appointment end time has passed
function isAppointmentPast(appt) {
  const apptEnd = new Date(`${appt.date}T${appt.time}`);
  apptEnd.setMinutes(apptEnd.getMinutes() + appt.durationMinutes);
  return apptEnd < new Date();
}


  //Open manage modal
  function openManage(appt) {
    setManageModal(appt);
    setNewStatus(appt.status);
    setReason("");
    setReDate(appt.date);
    setReTime(appt.time?.slice(0, 5) ?? "");
  }

  //Save appointment status
  function saveStatus() {
    if (!manageModal) return;
    setSaving(true);
    const payload = {
      ...manageModal, status: newStatus, reason: reason || null,
      date: newStatus === "RESCHEDULED" ? reDate : manageModal.date,
      time: newStatus === "RESCHEDULED" ? reTime + ":00" : manageModal.time,
    };
    axios.put(`${BASE}/api/appointment/update`, { appointment: payload }, { headers })
      .then(res => {
        const updated = res.data.appointment;
        setAppointments(p => p.map(a => a.id === updated.id ? updated : a));
        setManageModal(null);
        toast(`Marked as ${updated.status}`);
      })
      .catch(err => toast(err.response?.data?.message || "Update failed", "error"))
      .finally(() => setSaving(false));
  }

  //Save profile
  function saveProfile() {
    setEditSaving(true); setEditError("");
    axios.put(`${BASE}/api/doctor/update`, { doctor: editForm }, { headers })
      .then(res => { setDoctor(res.data.doctor ?? res.data); setEditModal(false); toast("Profile saved"); })
      .catch(err => { setEditError(err.response?.data?.message || "Save failed"); toast("Save failed", "error"); })
      .finally(() => setEditSaving(false));
  }

  //Open patient record + vitals
  function openRecord(appt) {
    setRecordModal(appt); setVitals(null);
    axios.get(`${BASE}/api/vitals/patient/${appt.patient.patientId}`, { headers })
      .then(res => setVitals(res.data || [])).catch(() => setVitals([]));
  }

  if (loading) return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center flex-column gap-3">
      <div className="spinner-border text-primary" />
      <p className="text-muted mb-0">Loading your dashboard…</p>
    </div>
  );

  return (
    <div className="min-vh-100 bg-body-tertiary">
      <TopNavbar onMyProfile={() => setProfileModal(true)} onEditProfile={() => setEditModal(true)} />

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "28px 20px" }}>

        {/* ── Banner ── */}
        <div className="rounded-4 p-4 mb-4 d-flex align-items-center justify-content-between flex-wrap gap-3"
          style={{ background: "linear-gradient(135deg,#1e3a5f,#0f172a)" }}>
          <div className="d-flex align-items-center gap-3">
            <div className="rounded-circle d-flex align-items-center justify-content-center fw-bold text-white"
              style={{ width: 52, height: 52, background: "#3b82f6", fontSize: 22, flexShrink: 0 }}>
              {doctor?.name?.charAt(0) ?? "D"}
            </div>
            <div>
              <p className="fw-bold text-white mb-0" style={{ fontSize: 19 }}>{doctor?.name}</p>
              <p className="mb-0" style={{ color: "#94a3b8", fontSize: 13 }}>{doctor?.department}</p>
              <p className="mb-0" style={{ color: "#64748b", fontSize: 12 }}>
                <i className="bi bi-clock me-1" />{doctor?.availabilitySchedule}
              </p>
            </div>
          </div>
          <div className="d-flex gap-4">
            {[["Today", todayList.length, "#60a5fa"], ["Total", appointments.length, "#fff"], ["Done", completedList.length, "#34d399"]].map(([l, v, c]) => (
              <div key={l} className="text-center">
                <p style={{ color: "#94a3b8", fontSize: 10, textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 }}>{l}</p>
                <p style={{ color: c, fontWeight: 700, fontSize: 26, margin: 0 }}>{v}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── KPI cards ── */}
        <div className="row g-3 mb-4">
          {[["Total", appointments.length, "#3b82f6"], ["Today", todayList.length, "#10b981"],
            ["Upcoming", upcomingList.length, "#8b5cf6"], ["Rescheduled", reschedList.length, "#f59e0b"],
            ["Completed", completedList.length, "#06b6d4"]].map(([l, v, c]) => (
            <div key={l} className="col">
              <div className="card border-0 shadow-sm h-100" style={{ borderTop: `3px solid ${c}`, borderRadius: 12 }}>
                <div className="card-body">
                  <p className="text-muted mb-1" style={{ fontSize: 12 }}>{l}</p>
                  <p style={{ fontSize: 28, fontWeight: 700, color: c, margin: 0 }}>{v}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ── Status breakdown ── */}
        {Object.keys(breakdown).length > 0 && (
          <div className="card border-0 shadow-sm mb-4 rounded-3">
            <div className="card-body">
              <p className="fw-semibold mb-3" style={{ fontSize: 13 }}>Appointments by status</p>
              <div className="d-flex gap-2 flex-wrap">
                {Object.entries(breakdown).map(([s, n]) => (
                  <div key={s} className="d-flex align-items-center gap-2 px-3 py-2 rounded-3 bg-body-secondary">
                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: STATUS[s]?.dot || "#9ca3af", flexShrink: 0 }} />
                    <span className="fw-semibold" style={{ fontSize: 12 }}>{s}</span>
                    <span className="fw-bold" style={{ fontSize: 17, color: STATUS[s]?.dot || "#9ca3af" }}>{n}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── Appointments table ── */}
        <div className="card border-0 shadow-sm rounded-3 overflow-hidden">

          {/* Tabs */}
          <div className="d-flex border-bottom px-3" style={{ overflowX: "auto" }}>
            {[["today", `Today (${todayList.length})`], ["upcoming", `Upcoming (${upcomingList.length})`],
              ["rescheduled", `Rescheduled (${reschedList.length})`], ["all", `All (${appointments.length})`]].map(([k, l]) => (
              <button key={k} onClick={() => setTab(k)}
                className="btn btn-link text-decoration-none fw-semibold px-3 py-3"
                style={{ fontSize: 13, whiteSpace: "nowrap", borderRadius: 0,
                  color: tab === k ? "#3b82f6" : "#6c757d",
                  borderBottom: tab === k ? "2px solid #3b82f6" : "2px solid transparent", marginBottom: -1 }}>
                {l}
                {k === "rescheduled" && reschedList.length > 0 &&
                  <span className="badge bg-warning text-dark ms-1" style={{ fontSize: 10 }}>!</span>}
              </button>
            ))}
          </div>

          {/* Filters */}
          <div className="d-flex gap-2 px-3 py-3 border-bottom flex-wrap align-items-center">
            <div className="input-group input-group-sm" style={{ maxWidth: 220 }}>
              <span className="input-group-text"><i className="bi bi-search text-muted" /></span>
              <input className="form-control" placeholder="Patient name…"
                value={filterName} onChange={e => setFilterName(e.target.value)} />
            </div>
            <div className="input-group input-group-sm" style={{ maxWidth: 180 }}>
              <span className="input-group-text"><i className="bi bi-calendar3 text-muted" /></span>
              <input type="date" className="form-control" value={filterDate} onChange={e => setFilterDate(e.target.value)} />
            </div>
            <select className="form-select form-select-sm" style={{ maxWidth: 160 }}
              value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
              <option value="">All statuses</option>
              {["BOOKED","COMPLETED","RESCHEDULED","PENDING","CANCELLED"].map(s => <option key={s}>{s}</option>)}
            </select>
            {(filterName || filterDate || filterStatus) &&
              <button className="btn btn-sm btn-outline-danger"
                onClick={() => { setFilterName(""); setFilterDate(""); setFilterStatus(""); }}>Clear</button>}
          </div>

          {/* Table */}
          <div className="p-3">
            {rows.length === 0 ? (
              <p className="text-center text-muted py-5 mb-0">
                {filterName || filterDate || filterStatus ? "No appointments match your filters." : "No appointments yet."}
              </p>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0" style={{ fontSize: 13 }}>
                  <thead className="table-light">
                    <tr>
                      {["#", "Patient", "Date", "Time", "Duration", "Status", "Actions"].map(h => (
                        <th key={h} className="text-muted fw-semibold border-0"
                          style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: 0.5 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(a => (
                      <tr key={a.id}>
                        <td><span className="badge bg-secondary-subtle text-secondary">{a.id}</span></td>
                        <td className="fw-semibold">{a.patient?.patientName ?? "—"}</td>
                        <td className="text-muted">
                          {a.date === today
                            ? <span className="text-success fw-semibold">Today</span>
                            : a.date}
                        </td>
                        <td className="text-muted">{a.time?.slice(0, 5) ?? "—"}</td>
                        <td className="text-muted">{a.durationMinutes} min</td>
                        <td><Badge status={a.status} /></td>
                        <td>
                          <div className="d-flex gap-1">
                            <button className="btn btn-sm btn-outline-primary" style={{ fontSize: 12 }}
                              onClick={() => openRecord(a)}>
                              <i className="bi bi-person me-1" />Record
                            </button>
                            <button className="btn btn-sm btn-outline-success" style={{ fontSize: 12 }}
                              onClick={() => loadNotes(a)}>
                              <i className="bi bi-journal-text me-1" />Notes
                            </button>
                            <button className="btn btn-sm btn-outline-warning" style={{ fontSize: 12 }}
                              onClick={() => openManage(a)}>
                              <i className="bi bi-gear me-1" />Manage
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/*MODALS*/}

      {/* Profile view */}
      {profileModal && (
        <Dialog title="My Profile" onClose={() => setProfileModal(false)}>
          <div className="d-flex align-items-center gap-3 mb-4">
            <div className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold"
              style={{ width: 60, height: 60, background: "#3b82f6", fontSize: 24, flexShrink: 0 }}>
              {doctor?.name?.charAt(0)}
            </div>
            <div>
              <p className="fw-bold mb-0" style={{ fontSize: 18 }}>{doctor?.name}</p>
              <p className="text-muted mb-1" style={{ fontSize: 13 }}>{doctor?.department}</p>
              <span className="badge bg-primary-subtle text-primary" style={{ fontSize: 11 }}>DOCTOR</span>
            </div>
          </div>
          <div className="row g-3">
            <div className="col-6"><Field label="Name"         value={doctor?.name} /></div>
            <div className="col-6"><Field label="Department"   value={doctor?.department} /></div>
            <div className="col-6"><Field label="Availability" value={doctor?.availabilitySchedule} /></div>
            <div className="col-6"><Field label="Email"        value={doctor?.email} /></div>
          </div>
          <button className="btn btn-primary w-100 mt-4"
            onClick={() => { setProfileModal(false); setEditModal(true); }}>
            <i className="bi bi-pencil me-2" />Edit profile
          </button>
        </Dialog>
      )}

      {/* Profile edit */}
      {editModal && (
        <Dialog title="Edit Profile" onClose={() => setEditModal(false)}>
          {editError && <div className="alert alert-danger py-2 mb-3" style={{ fontSize: 13 }}>{editError}</div>}
          <div className="d-flex flex-column gap-3">
            {[["Full name", "name", "text", "Dr. Jane Smith"],
              ["Department", "department", "text", "e.g. Cardiology"],
              ["Working hours", "availabilitySchedule", "text", "e.g. 09:00-17:00"],
              ["Email", "email", "email", "doctor@hospital.com"]].map(([l, f, t, ph]) => (
              <div key={f}>
                <label className="form-label fw-semibold" style={{ fontSize: 13 }}>{l}</label>
                <input type={t} className="form-control" placeholder={ph} value={editForm[f] || ""}
                  onChange={e => setEditForm(p => ({ ...p, [f]: e.target.value }))} />
              </div>
            ))}
          </div>
          <div className="d-flex gap-2 mt-4">
            <button className="btn btn-outline-secondary flex-fill" onClick={() => setEditModal(false)}>Cancel</button>
            <button className="btn btn-primary flex-fill" onClick={saveProfile} disabled={editSaving}>
              {editSaving ? <><span className="spinner-border spinner-border-sm me-2" />Saving…</> : "Save changes"}
            </button>
          </div>
        </Dialog>
      )}

      {/* Patient record + vitals */}
      {recordModal && (
        <Dialog title="Patient Record" onClose={() => setRecordModal(null)} wide>
          {recordModal.patient ? (
            <>
              <div className="d-flex align-items-center gap-3 mb-4">
                <div className="rounded-circle d-flex align-items-center justify-content-center fw-bold"
                  style={{ width: 48, height: 48, background: "#dbeafe", color: "#3b82f6", fontSize: 18, flexShrink: 0 }}>
                  {recordModal.patient.patientName?.charAt(0)}
                </div>
                <div>
                  <p className="fw-bold mb-0" style={{ fontSize: 17 }}>{recordModal.patient.patientName}</p>
                  <p className="text-muted mb-0" style={{ fontSize: 13 }}>Patient #{recordModal.patient.patientId}</p>
                </div>
              </div>
              <div className="row g-3 mb-3">
                <div className="col-6"><Field label="Date of birth"    value={recordModal.patient.patientDOB} /></div>
                <div className="col-6"><Field label="Gender"           value={recordModal.patient.patientGender} /></div>
                <div className="col-6"><Field label="Phone"            value={recordModal.patient.patientPhoneNumber} /></div>
                <div className="col-6"><Field label="Status"           value={recordModal.patient.patientStatus} /></div>
                <div className="col-12"><Field label="Medical history" value={recordModal.patient.patientMedicalHistory || "None recorded"} /></div>
              </div>
              <div className="bg-body-secondary rounded-3 p-3 mb-4">
                <p className="text-muted mb-1" style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: 0.5 }}>Appointment</p>
                <p className="mb-0" style={{ fontSize: 13 }}>
                  {recordModal.date} · {recordModal.time?.slice(0, 5)} · {recordModal.durationMinutes} min
                </p>
              </div>

              {/* Vitals */}
              <p className="fw-semibold mb-3" style={{ fontSize: 14 }}>
                <i className="bi bi-heart-pulse text-danger me-2" />Patient Vitals
              </p>
              {vitals === null ? (
                <p className="text-muted text-center py-3">
                  <span className="spinner-border spinner-border-sm me-2" />Loading vitals…
                </p>
              ) : vitals.length === 0 ? (
                <div className="text-center text-muted bg-body-secondary rounded-3 py-4">
                  <i className="bi bi-clipboard-x d-block fs-3 mb-2" />
                  No vitals recorded yet
                </div>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {vitals.map(v => (
                    <div key={v.vitalId} className="p-3 rounded-3 bg-body-secondary border-start border-danger border-3">
                      <div className="row g-2 mb-2">
                        {[["Blood pressure", v.bloodPressure, "bi-droplet-fill text-danger"],
                          ["Temperature", v.temperature != null ? `${v.temperature} °C` : null, "bi-thermometer-half text-warning"],
                          ["Pulse rate", v.pulseRate != null ? `${v.pulseRate} bpm` : null, "bi-heart-pulse text-danger"],
                          ["SpO2", v.spo2 != null ? `${v.spo2}%` : null, "bi-lungs text-primary"]].map(([l, val, ic]) => (
                          <div key={l} className="col-6 col-md-3">
                            <p className="text-muted mb-1" style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: 0.5 }}>{l}</p>
                            <p className="fw-semibold mb-0" style={{ fontSize: 14 }}>
                              <i className={`bi ${ic} me-1`} />{val ?? "—"}
                            </p>
                          </div>
                        ))}
                      </div>
                      <small className="text-muted">
                        <i className="bi bi-clock me-1" />
                        {v.recordedAt ? new Date(v.recordedAt).toLocaleString() : "—"}
                      </small>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : <p className="text-muted">No patient data.</p>}
        </Dialog>
      )}

      {/* Medical notes */}
      {notesModal && (
        <Dialog title={`Notes — ${notesModal.patient?.patientName}`} onClose={() => setNotesModal(null)} wide>
          <div className="mb-4">
            <label className="form-label fw-semibold" style={{ fontSize: 13 }}>Add a note</label>
            <textarea className="form-control" rows={3} placeholder="Write your clinical note here…"
              value={newNote} onChange={e => setNewNote(e.target.value)} style={{ resize: "vertical" }} />
            <button className="btn btn-primary btn-sm mt-2" onClick={addNote}
              disabled={noteBusy || !newNote.trim()}>
              {noteBusy ? "Saving…" : "Save note"}
            </button>
          </div>
          <hr />
          {notesModal.notes === null ? (
            <p className="text-center text-muted py-3">Loading…</p>
          ) : notesModal.notes.length === 0 ? (
            <p className="text-center text-muted py-4">No notes yet for this patient.</p>
          ) : (
            <div className="d-flex flex-column gap-3">
              {notesModal.notes.map(n => (
                <div key={n.noteId} className="p-3 rounded-3 bg-body-secondary border-start border-primary border-3">
                  {editingNote?.noteId === n.noteId ? (
                    <>
                      <textarea className="form-control form-control-sm mb-2" rows={2} style={{ resize: "vertical" }}
                        value={editingNote.text}
                        onChange={e => setEditingNote(p => ({ ...p, text: e.target.value }))} />
                      <div className="d-flex gap-2">
                        <button className="btn btn-primary btn-sm" onClick={updateNote} disabled={noteBusy}>
                          {noteBusy ? "Saving…" : "Save"}
                        </button>
                        <button className="btn btn-sm btn-outline-secondary" onClick={() => setEditingNote(null)}>Cancel</button>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="mb-2" style={{ fontSize: 13 }}>{n.note}</p>
                      <div className="d-flex align-items-center justify-content-between">
                        <small className="text-muted">
                          {n.doctorName} · {n.createdAt ? new Date(n.createdAt).toLocaleString() : ""}
                        </small>
                        <div className="d-flex gap-1">
                          <button className="btn btn-sm btn-outline-primary" style={{ fontSize: 11 }}
                            onClick={() => setEditingNote({ noteId: n.noteId, text: n.note })}>Edit</button>
                          <button className="btn btn-sm btn-outline-danger" style={{ fontSize: 11 }}
                            onClick={() => removeNote(n.noteId)}>Delete</button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </Dialog>
      )}

      {/* Manage appointment */}
      {manageModal && (
        <Dialog title="Update Appointment" onClose={() => setManageModal(null)}>
          {/* Appointment summary */}
          <div className="bg-body-secondary rounded-3 p-3 mb-4">
            <p className="fw-semibold mb-1">{manageModal.patient?.patientName}</p>
            <p className="text-muted mb-2" style={{ fontSize: 13 }}>
              <i className="bi bi-calendar3 me-2" />{manageModal.date}
              <i className="bi bi-clock ms-3 me-2" />{manageModal.time?.slice(0, 5)}
              <i className="bi bi-hourglass ms-3 me-2" />{manageModal.durationMinutes} min
            </p>
            <Badge status={manageModal.status} />
          </div>

          {/* Past appointment warning */}
          {manageModal.date < today && (
            <div className="alert alert-warning py-2 mb-3" style={{ fontSize: 12 }}>
              <i className="bi bi-exclamation-triangle me-2" />
              Past appointment — only Completed or Cancelled are allowed.
            </div>
          )}

          {/* Status picker */}
          <label className="form-label fw-semibold" style={{ fontSize: 13 }}>Change status to</label>
          <div className="d-flex gap-2 flex-wrap mb-3">

            {/* {["COMPLETED", "CANCELLED", "RESCHEDULED"].map(s => {
              const disabled = manageModal.date < today && s === "RESCHEDULED"; */}


            {["COMPLETED", "CANCELLED", "RESCHEDULED"].map(s => {
  const disabled =
    (s === "RESCHEDULED" && manageModal.date < today) ||
    (s === "COMPLETED"   && !isAppointmentPast(manageModal));


              return (
                <button key={s} disabled={disabled}
                  onClick={() => { if (!disabled) setNewStatus(s); }}
                  className={`btn btn-sm fw-semibold ${newStatus === s ? "btn-primary" : "btn-outline-secondary"}`}
                  style={{ borderRadius: 8, minWidth: 120, opacity: disabled ? 0.4 : 1 }}>
                  <i className={`bi me-1 ${s === "COMPLETED" ? "bi-check-circle" : s === "CANCELLED" ? "bi-x-circle" : "bi-arrow-repeat"}`} />
                  {s === "RESCHEDULED" ? "Reschedule" : s.charAt(0) + s.slice(1).toLowerCase()}
                </button>
              );
            })}
          </div>


          {/* Info message when COMPLETED is disabled */}
{!isAppointmentPast(manageModal) && (
  <small className="text-muted d-block mb-3">
    <i className="bi bi-info-circle me-1 text-warning"></i>
    COMPLETED will be available after the appointment ends
    ({manageModal.time?.slice(0, 5)}, {manageModal.durationMinutes} min).
  </small>
)}


          {/* New date/time for reschedule */}
          {newStatus === "RESCHEDULED" && (
            <div className="bg-body-secondary rounded-3 p-3 mb-3">
              <label className="form-label fw-semibold" style={{ fontSize: 13 }}>
                <i className="bi bi-calendar-event me-2 text-primary" />New date & time
                <span className="text-danger ms-1">*</span>
              </label>
              <div className="row g-2">
                <div className="col-6">
                  <input type="date" className="form-control form-control-sm"
                    min={today} value={reDate} onChange={e => setReDate(e.target.value)} />
                </div>
                <div className="col-6">
                  <input type="time" className="form-control form-control-sm"
                    value={reTime} onChange={e => setReTime(e.target.value)} />
                </div>
              </div>
              <small className="text-muted d-block mt-1">
                <i className="bi bi-info-circle me-1" />If this slot is taken you'll be asked to pick another.
              </small>
            </div>
          )}

          {/* Reason field */}
          {(newStatus === "CANCELLED" || newStatus === "RESCHEDULED") && (
            <div className="mb-4">
              <label className="form-label fw-semibold" style={{ fontSize: 13 }}>
                <i className="bi bi-chat-left-text me-2 text-primary" />Reason
                <span className="text-danger ms-1">*</span>
              </label>
              <textarea className="form-control form-control-sm" rows={3}
                placeholder={newStatus === "CANCELLED"
                  ? "e.g. Doctor unavailable due to emergency…"
                  : "e.g. Rescheduling due to prior commitment…"}
                value={reason} onChange={e => setReason(e.target.value)} style={{ resize: "vertical" }} />
              <small className="text-muted">Receptionist will be notified with this reason.</small>
            </div>
          )}

          {/* Save button */}
          <button className="btn btn-primary w-100" onClick={saveStatus}
            disabled={saving || !newStatus
              || ((newStatus === "CANCELLED" || newStatus === "RESCHEDULED") && !reason.trim())
              || (newStatus === "RESCHEDULED" && (!reDate || !reTime))}>
            {saving
              ? <><span className="spinner-border spinner-border-sm me-2" />Updating…</>
              : <><i className="bi bi-check2-circle me-2" />Confirm update</>}
          </button>
        </Dialog>
      )}

      <Toast toasts={toasts} />
    </div>
  );
}

// import axios from "axios";
// import { useEffect, useState } from "react";
// import { useNavigate } from "react-router-dom";
// import TopNavbar from "../common/TopNavbar";

// const BASE = "http://localhost:9002";

// // ── Status badge colors ───────────────────────────────────────────
// const STATUS_BADGE = {
//   COMPLETED:   "bg-success",
//   BOOKED:      "bg-primary",
//   PENDING:     "bg-warning text-dark",
//   RESCHEDULED: "bg-info text-dark",
//   CANCELLED:   "bg-danger",
// };

// // ── Reusable Badge component ──────────────────────────────────────
// function Badge({ status }) {
//   return (
//     <span className={`badge ${STATUS_BADGE[status] || "bg-secondary"}`}>
//       {status}
//     </span>
//   );
// }

// // ── Reusable Modal wrapper ────────────────────────────────────────
// function Modal({ title, onClose, children }) {
//   return (
//     <div className="modal show d-block" style={{ background: "rgba(0,0,0,0.5)" }}>
//       <div className="modal-dialog modal-lg modal-dialog-scrollable">
//         <div className="modal-content">
//           <div className="modal-header">
//             <h5 className="modal-title">{title}</h5>
//             <button className="btn-close" onClick={onClose} />
//           </div>
//           <div className="modal-body">{children}</div>
//         </div>
//       </div>
//     </div>
//   );
// }

// // ── Main Dashboard ────────────────────────────────────────────────
// export default function DoctorDD() {
//   const navigate = useNavigate();
//   const token    = localStorage.getItem("token");
//   const email    = localStorage.getItem("email");
//   const headers  = { Authorization: "Bearer " + token };

//   // ── State ─────────────────────────────────────────────────────
//   const [doctor,       setDoctor]       = useState(null);
//   const [appointments, setAppointments] = useState([]);
//   const [loading,      setLoading]      = useState(true);

//   // Table filters and active tab
//   const [tab,          setTab]          = useState("all");
//   const [filterName,   setFilterName]   = useState("");
//   const [filterDate,   setFilterDate]   = useState("");
//   const [filterStatus, setFilterStatus] = useState("");

//   // Modal visibility — null = closed, value = data to show
//   const [profileModal, setProfileModal] = useState(false);
//   const [editModal,    setEditModal]    = useState(false);
//   const [recordModal,  setRecordModal]  = useState(null); // appointment object
//   const [notesModal,   setNotesModal]   = useState(null); // { patient, notes }
//   const [manageModal,  setManageModal]  = useState(null); // appointment object

//   // Profile edit form
//   const [editForm,   setEditForm]   = useState({});
//   const [editSaving, setEditSaving] = useState(false);
//   const [editError,  setEditError]  = useState("");

//   // Medical notes
//   const [newNote,     setNewNote]     = useState("");
//   const [editingNote, setEditingNote] = useState(null);
//   const [noteBusy,    setNoteBusy]    = useState(false);

//   // Manage appointment modal fields
//   const [newStatus, setNewStatus] = useState("");
//   const [reason,    setReason]    = useState("");
//   const [reDate,    setReDate]    = useState("");
//   const [reTime,    setReTime]    = useState("");
//   const [saving,    setSaving]    = useState(false);

//   // Patient vitals
//   const [vitals, setVitals] = useState(null);

//   // ── Load doctor profile and appointments on mount ─────────────
//   useEffect(() => {
//     if (!email) { setLoading(false); return; }

//     axios.get(`${BASE}/api/doctor/by-email?email=${encodeURIComponent(email)}`, { headers })
//       .then(res => {
//         const d = res.data;

//         // First-time login — profile incomplete, redirect to complete-profile
//         if (!d.department || !d.availabilitySchedule) {
//           navigate("/complete-profile");
//           return;
//         }

//         setDoctor(d);
//         setEditForm({ id: d.id, name: d.name || "", department: d.department || "",
//           availabilitySchedule: d.availabilitySchedule || "", email: d.email || "" });

//         // Chain: fetch appointments for this doctor
//         return axios.get(`${BASE}/api/appointment/doctor/${d.id}`, { headers });
//       })
//       .then(res => { if (res) setAppointments(res.data || []); })
//       .catch(console.error)
//       .finally(() => setLoading(false));
//   }, []);

//   // ── Client-side computed lists from appointments array ────────
//   const today         = new Date().toISOString().split("T")[0];
//   const todayList     = appointments.filter(a => a.date === today);
//   const upcomingList  = appointments.filter(a => a.date > today);
//   const reschedList   = appointments.filter(a => a.status === "RESCHEDULED");
//   const completedList = appointments.filter(a => a.status === "COMPLETED");

//   // Filter rows based on active tab + search inputs
//   const tabData = { today: todayList, upcoming: upcomingList, rescheduled: reschedList, all: appointments };
//   const rows = (tabData[tab] || []).filter(a =>
//     (!filterName   || a.patient?.patientName?.toLowerCase().includes(filterName.toLowerCase())) &&
//     (!filterDate   || a.date === filterDate) &&
//     (!filterStatus || a.status === filterStatus)
//   );

//   // ── Check if appointment end time has already passed ──────────
//   function isAppointmentPast(appt) {
//     const end = new Date(`${appt.date}T${appt.time}`);
//     end.setMinutes(end.getMinutes() + appt.durationMinutes);
//     return end < new Date();
//   }

//   // ── Medical Notes functions ───────────────────────────────────
//   function loadNotes(appt) {
//     setNotesModal({ patient: appt.patient, notes: null });
//     setNewNote(""); setEditingNote(null);
//     axios.get(`${BASE}/api/medical-notes/patient/${appt.patient.patientId}`, { headers })
//       .then(res => setNotesModal(p => ({ ...p, notes: res.data })))
//       .catch(() => setNotesModal(p => ({ ...p, notes: [] })));
//   }

//   function refreshNotes(patientId) {
//     axios.get(`${BASE}/api/medical-notes/patient/${patientId}`, { headers })
//       .then(res => setNotesModal(p => ({ ...p, notes: res.data })))
//       .catch(console.error);
//   }

//   function addNote() {
//     if (!newNote.trim() || !doctor) return;
//     setNoteBusy(true);
//     axios.post(`${BASE}/api/medical-notes/add`,
//       { patientId: notesModal.patient.patientId, doctorId: doctor.id, note: newNote.trim() }, { headers })
//       .then(() => { refreshNotes(notesModal.patient.patientId); setNewNote(""); })
//       .catch(console.error)
//       .finally(() => setNoteBusy(false));
//   }

//   function updateNote() {
//     if (!editingNote?.text?.trim()) return;
//     setNoteBusy(true);
//     axios.put(`${BASE}/api/medical-notes/update/${editingNote.noteId}`,
//       { note: editingNote.text.trim() }, { headers })
//       .then(() => { refreshNotes(notesModal.patient.patientId); setEditingNote(null); })
//       .catch(console.error)
//       .finally(() => setNoteBusy(false));
//   }

//   function removeNote(noteId) {
//     if (!window.confirm("Delete this note?")) return;
//     axios.delete(`${BASE}/api/medical-notes/delete/${noteId}`, { headers })
//       .then(() => refreshNotes(notesModal.patient.patientId))
//       .catch(console.error);
//   }

//   // ── Open Manage modal with appointment data ───────────────────
//   function openManage(appt) {
//     setManageModal(appt);
//     setNewStatus(appt.status);
//     setReason("");
//     setReDate(appt.date);
//     setReTime(appt.time?.slice(0, 5) || "");
//   }

//   // ── Submit appointment status update ─────────────────────────
//   function saveStatus() {
//     if (!manageModal) return;
//     setSaving(true);

//     const payload = {
//       ...manageModal,
//       status: newStatus,
//       reason: reason || null,
//       date: newStatus === "RESCHEDULED" ? reDate : manageModal.date,
//       time: newStatus === "RESCHEDULED" ? reTime + ":00" : manageModal.time,
//     };

//     axios.put(`${BASE}/api/appointment/update`, { appointment: payload }, { headers })
//       .then(res => {
//         const updated = res.data.appointment;
//         // Update just this appointment in the list — no full reload needed
//         setAppointments(prev => prev.map(a => a.id === updated.id ? updated : a));
//         setManageModal(null);
//         alert(`Appointment marked as ${updated.status}`);
//       })
//       .catch(err => alert(err.response?.data?.message || "Update failed"))
//       .finally(() => setSaving(false));
//   }

//   // ── Submit profile edit ───────────────────────────────────────
//   function saveProfile() {
//     setEditSaving(true); setEditError("");
//     axios.put(`${BASE}/api/doctor/update`, { doctor: editForm }, { headers })
//       .then(res => { setDoctor(res.data.doctor ?? res.data); setEditModal(false); })
//       .catch(err => setEditError(err.response?.data?.message || "Save failed"))
//       .finally(() => setEditSaving(false));
//   }

//   // ── Open patient record and load vitals ───────────────────────
//   function openRecord(appt) {
//     setRecordModal(appt);
//     setVitals(null); // show spinner until loaded
//     axios.get(`${BASE}/api/vitals/patient/${appt.patient.patientId}`, { headers })
//       .then(res => setVitals(res.data || []))
//       .catch(() => setVitals([]));
//   }

//   // ── Loading screen ────────────────────────────────────────────
//   if (loading) return (
//     <div className="d-flex justify-content-center align-items-center min-vh-100">
//       <div className="spinner-border text-primary me-3" />
//       <span className="text-muted">Loading dashboard...</span>
//     </div>
//   );

//   // ══════════════════════════════════════════════════════════════
//   return (
//     <div className="min-vh-100 bg-light">
//       <TopNavbar onMyProfile={() => setProfileModal(true)} onEditProfile={() => setEditModal(true)} />

//       <div className="container py-4">

//         {/* ── Doctor Info Banner ── */}
//         <div className="card bg-dark text-white mb-4">
//           <div className="card-body d-flex justify-content-between align-items-center flex-wrap gap-3">
//             <div>
//               <h5 className="mb-1">{doctor?.name}</h5>
//               <p className="mb-0 text-secondary">{doctor?.department} · {doctor?.availabilitySchedule}</p>
//             </div>
//             <div className="d-flex gap-4 text-center">
//               <div><div className="fs-4 fw-bold">{todayList.length}</div><small className="text-secondary">Today</small></div>
//               <div><div className="fs-4 fw-bold">{appointments.length}</div><small className="text-secondary">Total</small></div>
//               <div><div className="fs-4 fw-bold text-success">{completedList.length}</div><small className="text-secondary">Done</small></div>
//             </div>
//           </div>
//         </div>

//         {/* ── KPI Summary Cards ── */}
//         <div className="row g-3 mb-4">
//           {[
//             ["Total",       appointments.length,  "primary"],
//             ["Today",       todayList.length,      "success"],
//             ["Upcoming",    upcomingList.length,   "info"],
//             ["Rescheduled", reschedList.length,    "warning"],
//             ["Completed",   completedList.length,  "secondary"],
//           ].map(([label, value, color]) => (
//             <div key={label} className="col">
//               <div className={`card border-${color} border-2`}>
//                 <div className="card-body py-2">
//                   <small className="text-muted">{label}</small>
//                   <div className={`fs-4 fw-bold text-${color}`}>{value}</div>
//                 </div>
//               </div>
//             </div>
//           ))}
//         </div>

//         {/* ── Appointments Table ── */}
//         <div className="card">
//           <div className="card-header">

//             {/* Tab buttons */}
//             <div className="d-flex gap-2 mb-3 flex-wrap">
//               {[
//                 ["all",        `All (${appointments.length})`],
//                 ["today",      `Today (${todayList.length})`],
//                 ["upcoming",   `Upcoming (${upcomingList.length})`],
//                 ["rescheduled",`Rescheduled (${reschedList.length})`],
//               ].map(([key, label]) => (
//                 <button key={key}
//                   className={`btn btn-sm ${tab === key ? "btn-primary" : "btn-outline-secondary"}`}
//                   onClick={() => setTab(key)}>
//                   {label}
//                 </button>
//               ))}
//             </div>

//             {/* Filter inputs */}
//             <div className="d-flex gap-2 flex-wrap">
//               <input className="form-control form-control-sm" style={{ maxWidth: 200 }}
//                 placeholder="Search patient..." value={filterName}
//                 onChange={e => setFilterName(e.target.value)} />

//               <input type="date" className="form-control form-control-sm" style={{ maxWidth: 160 }}
//                 value={filterDate} onChange={e => setFilterDate(e.target.value)} />

//               <select className="form-select form-select-sm" style={{ maxWidth: 160 }}
//                 value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
//                 <option value="">All statuses</option>
//                 {["BOOKED","COMPLETED","RESCHEDULED","CANCELLED","PENDING"].map(s =>
//                   <option key={s}>{s}</option>)}
//               </select>

//               {(filterName || filterDate || filterStatus) && (
//                 <button className="btn btn-sm btn-outline-danger"
//                   onClick={() => { setFilterName(""); setFilterDate(""); setFilterStatus(""); }}>
//                   Clear
//                 </button>
//               )}
//             </div>
//           </div>

//           {/* Table body */}
//           <div className="card-body p-0">
//             {rows.length === 0 ? (
//               <p className="text-center text-muted py-4">No appointments found.</p>
//             ) : (
//               <div className="table-responsive">
//                 <table className="table table-hover mb-0">
//                   <thead className="table-light">
//                     <tr>
//                       <th>#</th>
//                       <th>Patient</th>
//                       <th>Date</th>
//                       <th>Time</th>
//                       <th>Duration</th>
//                       <th>Status</th>
//                       <th>Actions</th>
//                     </tr>
//                   </thead>
//                   <tbody>
//                     {rows.map(a => (
//                       <tr key={a.id}>
//                         <td>{a.id}</td>
//                         <td>{a.patient?.patientName || "—"}</td>
//                         <td>{a.date === today ? <span className="text-success fw-semibold">Today</span> : a.date}</td>
//                         <td>{a.time?.slice(0, 5)}</td>
//                         <td>{a.durationMinutes} min</td>
//                         <td><Badge status={a.status} /></td>
//                         <td>
//                           <div className="d-flex gap-1">
//                             <button className="btn btn-sm btn-outline-primary"
//                               onClick={() => openRecord(a)}>Record</button>
//                             <button className="btn btn-sm btn-outline-success"
//                               onClick={() => loadNotes(a)}>Notes</button>
//                             <button className="btn btn-sm btn-outline-warning"
//                               onClick={() => openManage(a)}>Manage</button>
//                           </div>
//                         </td>
//                       </tr>
//                     ))}
//                   </tbody>
//                 </table>
//               </div>
//             )}
//           </div>
//         </div>
//       </div>

//       {/* ══════════════════════════════════════════════════════════
//           MODALS
//       ══════════════════════════════════════════════════════════ */}

//       {/* ── My Profile Modal ── */}
//       {profileModal && (
//         <Modal title="My Profile" onClose={() => setProfileModal(false)}>
//           <p><strong>Name:</strong> {doctor?.name}</p>
//           <p><strong>Department:</strong> {doctor?.department}</p>
//           <p><strong>Working Hours:</strong> {doctor?.availabilitySchedule}</p>
//           <p><strong>Email:</strong> {doctor?.email}</p>
//           <button className="btn btn-primary"
//             onClick={() => { setProfileModal(false); setEditModal(true); }}>
//             Edit Profile
//           </button>
//         </Modal>
//       )}

//       {/* ── Edit Profile Modal ── */}
//       {editModal && (
//         <Modal title="Edit Profile" onClose={() => setEditModal(false)}>
//           {editError && <div className="alert alert-danger">{editError}</div>}

//           <div className="mb-3">
//             <label className="form-label">Full Name</label>
//             <input className="form-control" value={editForm.name || ""}
//               onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))} />
//           </div>
//           <div className="mb-3">
//             <label className="form-label">Department</label>
//             <input className="form-control" value={editForm.department || ""}
//               onChange={e => setEditForm(p => ({ ...p, department: e.target.value }))} />
//           </div>
//           <div className="mb-3">
//             <label className="form-label">Working Hours (e.g. 09:00-17:00)</label>
//             <input className="form-control" value={editForm.availabilitySchedule || ""}
//               onChange={e => setEditForm(p => ({ ...p, availabilitySchedule: e.target.value }))} />
//           </div>
//           <div className="mb-3">
//             <label className="form-label">Email</label>
//             <input type="email" className="form-control" value={editForm.email || ""}
//               onChange={e => setEditForm(p => ({ ...p, email: e.target.value }))} />
//           </div>

//           <div className="d-flex gap-2">
//             <button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button>
//             <button className="btn btn-primary" onClick={saveProfile} disabled={editSaving}>
//               {editSaving ? "Saving..." : "Save Changes"}
//             </button>
//           </div>
//         </Modal>
//       )}

//       {/* ── Patient Record + Vitals Modal ── */}
//       {recordModal && (
//         <Modal title="Patient Record" onClose={() => setRecordModal(null)}>
//           <h6>{recordModal.patient?.patientName}</h6>
//           <p className="text-muted mb-3">Patient #{recordModal.patient?.patientId}</p>

//           <table className="table table-bordered table-sm mb-4">
//             <tbody>
//               <tr><td><strong>Date of Birth</strong></td><td>{recordModal.patient?.patientDOB}</td></tr>
//               <tr><td><strong>Gender</strong></td><td>{recordModal.patient?.patientGender}</td></tr>
//               <tr><td><strong>Phone</strong></td><td>{recordModal.patient?.patientPhoneNumber}</td></tr>
//               <tr><td><strong>Status</strong></td><td>{recordModal.patient?.patientStatus}</td></tr>
//               <tr><td><strong>Medical History</strong></td><td>{recordModal.patient?.patientMedicalHistory || "None"}</td></tr>
//               <tr><td><strong>Appointment</strong></td>
//                 <td>{recordModal.date} at {recordModal.time?.slice(0, 5)} ({recordModal.durationMinutes} min)</td></tr>
//             </tbody>
//           </table>

//           <h6>Vitals</h6>
//           {vitals === null ? (
//             <p className="text-muted"><span className="spinner-border spinner-border-sm me-2" />Loading vitals...</p>
//           ) : vitals.length === 0 ? (
//             <p className="text-muted">No vitals recorded yet.</p>
//           ) : (
//             vitals.map(v => (
//               <div key={v.vitalId} className="card mb-2">
//                 <div className="card-body py-2">
//                   <div className="row">
//                     <div className="col-3"><small className="text-muted">Blood Pressure</small><div>{v.bloodPressure || "—"}</div></div>
//                     <div className="col-3"><small className="text-muted">Temperature</small><div>{v.temperature ? `${v.temperature} °C` : "—"}</div></div>
//                     <div className="col-3"><small className="text-muted">Pulse Rate</small><div>{v.pulseRate ? `${v.pulseRate} bpm` : "—"}</div></div>
//                     <div className="col-3"><small className="text-muted">SpO2</small><div>{v.spo2 ? `${v.spo2}%` : "—"}</div></div>
//                   </div>
//                   <small className="text-muted">
//                     {v.recordedAt ? new Date(v.recordedAt).toLocaleString() : ""}
//                   </small>
//                 </div>
//               </div>
//             ))
//           )}
//         </Modal>
//       )}

//       {/* ── Medical Notes Modal ── */}
//       {notesModal && (
//         <Modal title={`Notes — ${notesModal.patient?.patientName}`} onClose={() => setNotesModal(null)}>

//           {/* Add new note */}
//           <div className="mb-4">
//             <label className="form-label fw-semibold">Add Note</label>
//             <textarea className="form-control mb-2" rows={3}
//               placeholder="Write your clinical note here..."
//               value={newNote} onChange={e => setNewNote(e.target.value)} />
//             <button className="btn btn-primary btn-sm" onClick={addNote}
//               disabled={noteBusy || !newNote.trim()}>
//               {noteBusy ? "Saving..." : "Save Note"}
//             </button>
//           </div>

//           <hr />

//           {/* Existing notes list */}
//           {notesModal.notes === null ? (
//             <p className="text-muted text-center">Loading...</p>
//           ) : notesModal.notes.length === 0 ? (
//             <p className="text-muted text-center">No notes yet.</p>
//           ) : (
//             notesModal.notes.map(n => (
//               <div key={n.noteId} className="card mb-2">
//                 <div className="card-body py-2">
//                   {editingNote?.noteId === n.noteId ? (
//                     <>
//                       <textarea className="form-control form-control-sm mb-2" rows={2}
//                         value={editingNote.text}
//                         onChange={e => setEditingNote(p => ({ ...p, text: e.target.value }))} />
//                       <div className="d-flex gap-2">
//                         <button className="btn btn-primary btn-sm" onClick={updateNote} disabled={noteBusy}>
//                           {noteBusy ? "Saving..." : "Save"}
//                         </button>
//                         <button className="btn btn-secondary btn-sm" onClick={() => setEditingNote(null)}>Cancel</button>
//                       </div>
//                     </>
//                   ) : (
//                     <>
//                       <p className="mb-1">{n.note}</p>
//                       <div className="d-flex justify-content-between align-items-center">
//                         <small className="text-muted">
//                           {n.doctorName} · {n.createdAt ? new Date(n.createdAt).toLocaleString() : ""}
//                         </small>
//                         <div className="d-flex gap-1">
//                           <button className="btn btn-sm btn-outline-primary"
//                             onClick={() => setEditingNote({ noteId: n.noteId, text: n.note })}>Edit</button>
//                           <button className="btn btn-sm btn-outline-danger"
//                             onClick={() => removeNote(n.noteId)}>Delete</button>
//                         </div>
//                       </div>
//                     </>
//                   )}
//                 </div>
//               </div>
//             ))
//           )}
//         </Modal>
//       )}

//       {/* ── Manage Appointment Modal ── */}
//       {manageModal && (
//         <Modal title="Manage Appointment" onClose={() => setManageModal(null)}>

//           {/* Appointment summary */}
//           <div className="alert alert-light border mb-3">
//             <strong>{manageModal.patient?.patientName}</strong><br />
//             <small>{manageModal.date} at {manageModal.time?.slice(0, 5)} · {manageModal.durationMinutes} min</small><br />
//             <Badge status={manageModal.status} />
//           </div>

//           {/* Warning for past appointments */}
//           {manageModal.date < today && (
//             <div className="alert alert-warning">
//               Past appointment — Rescheduling is not allowed.
//             </div>
//           )}

//           {/* Status buttons */}
//           <div className="mb-3">
//             <label className="form-label fw-semibold">Change Status To</label>
//             <div className="d-flex gap-2 flex-wrap">
//               {["COMPLETED", "CANCELLED", "RESCHEDULED"].map(s => {
//                 const disabled =
//                   (s === "RESCHEDULED" && manageModal.date < today) ||
//                   (s === "COMPLETED"   && !isAppointmentPast(manageModal));
//                 return (
//                   <button key={s}
//                     className={`btn btn-sm ${newStatus === s ? "btn-primary" : "btn-outline-secondary"}`}
//                     disabled={disabled}
//                     onClick={() => { if (!disabled) setNewStatus(s); }}
//                     style={{ opacity: disabled ? 0.4 : 1 }}>
//                     {s}
//                   </button>
//                 );
//               })}
//             </div>

//             {/* Info: why COMPLETED is disabled */}
//             {!isAppointmentPast(manageModal) && (
//               <small className="text-muted">
//                 COMPLETED available after appointment ends ({manageModal.time?.slice(0, 5)}, {manageModal.durationMinutes} min).
//               </small>
//             )}
//           </div>

//           {/* New date/time for reschedule */}
//           {newStatus === "RESCHEDULED" && (
//             <div className="row g-2 mb-3">
//               <div className="col-6">
//                 <label className="form-label">New Date <span className="text-danger">*</span></label>
//                 <input type="date" className="form-control form-control-sm"
//                   min={today} value={reDate} onChange={e => setReDate(e.target.value)} />
//               </div>
//               <div className="col-6">
//                 <label className="form-label">New Time <span className="text-danger">*</span></label>
//                 <input type="time" className="form-control form-control-sm"
//                   value={reTime} onChange={e => setReTime(e.target.value)} />
//               </div>
//             </div>
//           )}

//           {/* Reason field for CANCELLED and RESCHEDULED */}
//           {(newStatus === "CANCELLED" || newStatus === "RESCHEDULED") && (
//             <div className="mb-3">
//               <label className="form-label fw-semibold">
//                 Reason <span className="text-danger">*</span>
//               </label>
//               <textarea className="form-control" rows={3}
//                 placeholder={newStatus === "CANCELLED"
//                   ? "e.g. Doctor unavailable due to emergency..."
//                   : "e.g. Rescheduling due to prior commitment..."}
//                 value={reason} onChange={e => setReason(e.target.value)} />
//               <small className="text-muted">Receptionists will be notified with this reason.</small>
//             </div>
//           )}

//           {/* Confirm button */}
//           <button className="btn btn-primary w-100" onClick={saveStatus}
//             disabled={
//               saving || !newStatus ||
//               ((newStatus === "CANCELLED" || newStatus === "RESCHEDULED") && !reason.trim()) ||
//               (newStatus === "RESCHEDULED" && (!reDate || !reTime))
//             }>
//             {saving ? "Updating..." : "Confirm Update"}
//           </button>
//         </Modal>
//       )}

//     </div>
//   );
// }



// import axios from "axios";
// import { useEffect, useState } from "react";
// import { useNavigate } from "react-router-dom";
// import TopNavbar from "../common/TopNavbar";

// const BASE = "http://localhost:9002";

// // ── Status badge colors ───────────────────────────────────────────
// const STATUS_BADGE = {
//   COMPLETED:   "bg-success",
//   BOOKED:      "bg-primary",
//   PENDING:     "bg-warning text-dark",
//   RESCHEDULED: "bg-info text-dark",
//   CANCELLED:   "bg-danger",
// };

// // ── Reusable Badge component ──────────────────────────────────────
// function Badge({ status }) {
//   return (
//     <span className={`badge ${STATUS_BADGE[status] || "bg-secondary"}`}>
//       {status}
//     </span>
//   );
// }

// // ── Reusable Modal wrapper ────────────────────────────────────────
// function Modal({ title, onClose, children }) {
//   return (
//     <div className="modal show d-block" style={{ background: "rgba(0,0,0,0.5)" }}>
//       <div className="modal-dialog modal-lg modal-dialog-scrollable">
//         <div className="modal-content">
//           <div className="modal-header bg-white border-bottom">
//             <h5 className="modal-title fw-bold">{title}</h5>
//             <button className="btn-close" onClick={onClose} />
//           </div>
//           <div className="modal-body">{children}</div>
//         </div>
//       </div>
//     </div>
//   );
// }

// // ── Main Dashboard ────────────────────────────────────────────────
// export default function DoctorDD() {
//   const navigate = useNavigate();
//   const token    = localStorage.getItem("token");
//   const email    = localStorage.getItem("email");
//   const headers  = { Authorization: "Bearer " + token };

//   // ── State ─────────────────────────────────────────────────────
//   const [doctor,       setDoctor]       = useState(null);
//   const [appointments, setAppointments] = useState([]);
//   const [loading,      setLoading]      = useState(true);

//   // Table filters and active tab
//   const [tab,          setTab]          = useState("all");
//   const [filterName,   setFilterName]   = useState("");
//   const [filterDate,   setFilterDate]   = useState("");
//   const [filterStatus, setFilterStatus] = useState("");

//   // Modal visibility — null = closed, value = data to show
//   const [profileModal, setProfileModal] = useState(false);
//   const [editModal,    setEditModal]    = useState(false);
//   const [recordModal,  setRecordModal]  = useState(null);
//   const [notesModal,   setNotesModal]   = useState(null);
//   const [manageModal,  setManageModal]  = useState(null);

//   // Profile edit form
//   const [editForm,   setEditForm]   = useState({});
//   const [editSaving, setEditSaving] = useState(false);
//   const [editError,  setEditError]  = useState("");

//   // Medical notes
//   const [newNote,     setNewNote]     = useState("");
//   const [editingNote, setEditingNote] = useState(null);
//   const [noteBusy,    setNoteBusy]    = useState(false);

//   // Manage appointment modal fields
//   const [newStatus, setNewStatus] = useState("");
//   const [reason,    setReason]    = useState("");
//   const [reDate,    setReDate]    = useState("");
//   const [reTime,    setReTime]    = useState("");
//   const [saving,    setSaving]    = useState(false);

//   // Patient vitals
//   const [vitals, setVitals] = useState(null);

//   // ── Load doctor profile and appointments on mount ─────────────
//   useEffect(() => {
//     if (!email) { setLoading(false); return; }

//     axios.get(`${BASE}/api/doctor/by-email?email=${encodeURIComponent(email)}`, { headers })
//       .then(res => {
//         const d = res.data;
//         if (!d.department || !d.availabilitySchedule) {
//           navigate("/complete-profile");
//           return;
//         }
//         setDoctor(d);
//         setEditForm({ id: d.id, name: d.name || "", department: d.department || "",
//           availabilitySchedule: d.availabilitySchedule || "", email: d.email || "" });
//         return axios.get(`${BASE}/api/appointment/doctor/${d.id}`, { headers });
//       })
//       .then(res => { if (res) setAppointments(res.data || []); })
//       .catch(console.error)
//       .finally(() => setLoading(false));
//   }, []);

//   // ── Client-side computed lists ────────────────────────────────
//   const today         = new Date().toISOString().split("T")[0];
//   const todayList     = appointments.filter(a => a.date === today);
//   const upcomingList  = appointments.filter(a => a.date > today);
//   const reschedList   = appointments.filter(a => a.status === "RESCHEDULED");
//   const completedList = appointments.filter(a => a.status === "COMPLETED");

//   // Filter rows based on active tab + search inputs
//   const tabData = { today: todayList, upcoming: upcomingList, rescheduled: reschedList, all: appointments };
//   const rows = (tabData[tab] || []).filter(a =>
//     (!filterName   || a.patient?.patientName?.toLowerCase().includes(filterName.toLowerCase())) &&
//     (!filterDate   || a.date === filterDate) &&
//     (!filterStatus || a.status === filterStatus)
//   );

//   // ── Check if appointment end time has passed ──────────────────
//   function isAppointmentPast(appt) {
//     const end = new Date(`${appt.date}T${appt.time}`);
//     end.setMinutes(end.getMinutes() + appt.durationMinutes);
//     return end < new Date();
//   }

//   // ── Medical Notes functions ───────────────────────────────────
//   function loadNotes(appt) {
//     setNotesModal({ patient: appt.patient, notes: null });
//     setNewNote(""); setEditingNote(null);
//     axios.get(`${BASE}/api/medical-notes/patient/${appt.patient.patientId}`, { headers })
//       .then(res => setNotesModal(p => ({ ...p, notes: res.data })))
//       .catch(() => setNotesModal(p => ({ ...p, notes: [] })));
//   }

//   function refreshNotes(patientId) {
//     axios.get(`${BASE}/api/medical-notes/patient/${patientId}`, { headers })
//       .then(res => setNotesModal(p => ({ ...p, notes: res.data })))
//       .catch(console.error);
//   }

//   function addNote() {
//     if (!newNote.trim() || !doctor) return;
//     setNoteBusy(true);
//     axios.post(`${BASE}/api/medical-notes/add`,
//       { patientId: notesModal.patient.patientId, doctorId: doctor.id, note: newNote.trim() }, { headers })
//       .then(() => { refreshNotes(notesModal.patient.patientId); setNewNote(""); })
//       .catch(console.error)
//       .finally(() => setNoteBusy(false));
//   }

//   function updateNote() {
//     if (!editingNote?.text?.trim()) return;
//     setNoteBusy(true);
//     axios.put(`${BASE}/api/medical-notes/update/${editingNote.noteId}`,
//       { note: editingNote.text.trim() }, { headers })
//       .then(() => { refreshNotes(notesModal.patient.patientId); setEditingNote(null); })
//       .catch(console.error)
//       .finally(() => setNoteBusy(false));
//   }

//   function removeNote(noteId) {
//     if (!window.confirm("Delete this note?")) return;
//     axios.delete(`${BASE}/api/medical-notes/delete/${noteId}`, { headers })
//       .then(() => refreshNotes(notesModal.patient.patientId))
//       .catch(console.error);
//   }

//   // ── Open Manage modal ─────────────────────────────────────────
//   function openManage(appt) {
//     setManageModal(appt);
//     setNewStatus(appt.status);
//     setReason("");
//     setReDate(appt.date);
//     setReTime(appt.time?.slice(0, 5) || "");
//   }

//   // ── Submit appointment status update ─────────────────────────
//   function saveStatus() {
//     if (!manageModal) return;
//     setSaving(true);
//     const payload = {
//       ...manageModal,
//       status: newStatus,
//       reason: reason || null,
//       date: newStatus === "RESCHEDULED" ? reDate : manageModal.date,
//       time: newStatus === "RESCHEDULED" ? reTime + ":00" : manageModal.time,
//     };
//     axios.put(`${BASE}/api/appointment/update`, { appointment: payload }, { headers })
//       .then(res => {
//         const updated = res.data.appointment;
//         setAppointments(prev => prev.map(a => a.id === updated.id ? updated : a));
//         setManageModal(null);
//         alert(`Appointment marked as ${updated.status}`);
//       })
//       .catch(err => alert(err.response?.data?.message || "Update failed"))
//       .finally(() => setSaving(false));
//   }

//   // ── Submit profile edit ───────────────────────────────────────
//   function saveProfile() {
//     setEditSaving(true); setEditError("");
//     axios.put(`${BASE}/api/doctor/update`, { doctor: editForm }, { headers })
//       .then(res => { setDoctor(res.data.doctor ?? res.data); setEditModal(false); })
//       .catch(err => setEditError(err.response?.data?.message || "Save failed"))
//       .finally(() => setEditSaving(false));
//   }

//   // ── Open patient record + vitals ──────────────────────────────
//   function openRecord(appt) {
//     setRecordModal(appt);
//     setVitals(null);
//     axios.get(`${BASE}/api/vitals/patient/${appt.patient.patientId}`, { headers })
//       .then(res => setVitals(res.data || []))
//       .catch(() => setVitals([]));
//   }

//   // ── Loading screen ────────────────────────────────────────────
//   if (loading) return (
//     <div className="d-flex justify-content-center align-items-center min-vh-100">
//       <div className="spinner-border text-primary me-3" />
//       <span className="text-muted">Loading dashboard...</span>
//     </div>
//   );

//   // ══════════════════════════════════════════════════════════════
//   return (
//     <div className="min-vh-100 bg-light">
//       <TopNavbar onMyProfile={() => setProfileModal(true)} onEditProfile={() => setEditModal(true)} />

//       <div className="container-fluid px-4 py-4">

//         {/* ── Welcome Banner ── */}
//         <div className="rounded-3 p-4 mb-4 text-white"
//           style={{
//             background: "linear-gradient(135deg, rgba(13,110,253,0.9), rgba(10,88,202,0.9))",
//             boxShadow: "0 4px 20px rgba(0,0,0,0.12)"
//           }}>
//           <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
//             <div>
//               <h4 className="mb-1 fw-bold">👨‍⚕️ {doctor?.name}</h4>
//               <p className="mb-0" style={{ opacity: 0.85 }}>
//                 {doctor?.department} &nbsp;·&nbsp; 🕐 {doctor?.availabilitySchedule}
//               </p>
//             </div>
//             <div className="d-flex gap-4 text-center">
//               <div>
//                 <div className="fs-3 fw-bold">{todayList.length}</div>
//                 <small style={{ opacity: 0.8 }}>Today</small>
//               </div>
//               <div>
//                 <div className="fs-3 fw-bold">{appointments.length}</div>
//                 <small style={{ opacity: 0.8 }}>Total</small>
//               </div>
//               <div>
//                 <div className="fs-3 fw-bold">{completedList.length}</div>
//                 <small style={{ opacity: 0.8 }}>Completed</small>
//               </div>
//             </div>
//           </div>
//         </div>

//         {/* ── KPI Cards ── */}
//         <div className="row g-3 mb-4">
//           {[
//             ["Total",       appointments.length,  "primary"],
//             ["Today",       todayList.length,      "success"],
//             ["Upcoming",    upcomingList.length,   "info"],
//             ["Rescheduled", reschedList.length,    "warning"],
//             ["Completed",   completedList.length,  "secondary"],
//           ].map(([label, value, color]) => (
//             <div key={label} className="col">
//               <div className={`card border-0 shadow-sm border-start border-4 border-${color}`}>
//                 <div className="card-body py-3">
//                   <p className="text-muted small mb-1 text-uppercase fw-semibold"
//                     style={{ fontSize: "0.7rem" }}>{label}</p>
//                   <div className={`fs-4 fw-bold text-${color}`}>{value}</div>
//                 </div>
//               </div>
//             </div>
//           ))}
//         </div>

//         {/* ── Appointments Card ── */}
//         <div className="card border-0 shadow-sm">

//           {/* Card Header — Tabs + Filters */}
//           <div className="card-header bg-white border-bottom py-3">

//             {/* Tabs */}
//             <div className="d-flex gap-2 mb-3 flex-wrap">
//               {[
//                 ["all",         `All (${appointments.length})`],
//                 ["today",       `Today (${todayList.length})`],
//                 ["upcoming",    `Upcoming (${upcomingList.length})`],
//                 ["rescheduled", `Rescheduled (${reschedList.length})`],
//               ].map(([key, label]) => (
//                 <button key={key}
//                   className={`btn btn-sm ${tab === key ? "btn-primary" : "btn-outline-secondary"}`}
//                   onClick={() => setTab(key)}>
//                   {label}
//                 </button>
//               ))}
//             </div>

//             {/* Filters */}
//             <div className="d-flex gap-2 flex-wrap">
//               <input className="form-control form-control-sm" style={{ maxWidth: 200 }}
//                 placeholder="Search patient..." value={filterName}
//                 onChange={e => setFilterName(e.target.value)} />
//               <input type="date" className="form-control form-control-sm" style={{ maxWidth: 160 }}
//                 value={filterDate} onChange={e => setFilterDate(e.target.value)} />
//               <select className="form-select form-select-sm" style={{ maxWidth: 160 }}
//                 value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
//                 <option value="">All statuses</option>
//                 {["BOOKED","COMPLETED","RESCHEDULED","CANCELLED","PENDING"].map(s =>
//                   <option key={s}>{s}</option>)}
//               </select>
//               {(filterName || filterDate || filterStatus) && (
//                 <button className="btn btn-sm btn-outline-danger"
//                   onClick={() => { setFilterName(""); setFilterDate(""); setFilterStatus(""); }}>
//                   Clear
//                 </button>
//               )}
//             </div>
//           </div>

//           {/* Table */}
//           <div className="card-body p-0">
//             {rows.length === 0 ? (
//               <p className="text-center text-muted py-5 mb-0">No appointments found.</p>
//             ) : (
//               <div className="table-responsive">
//                 <table className="table table-hover align-middle mb-0">
//                   <thead className="table-light">
//                     <tr>
//                       <th>#</th>
//                       <th>Patient</th>
//                       <th>Date</th>
//                       <th>Time</th>
//                       <th>Duration</th>
//                       <th>Status</th>
//                       <th>Actions</th>
//                     </tr>
//                   </thead>
//                   <tbody>
//                     {rows.map(a => (
//                       <tr key={a.id}>
//                         <td className="text-muted">{a.id}</td>
//                         <td className="fw-semibold">{a.patient?.patientName || "—"}</td>
//                         <td>
//                           {a.date === today
//                             ? <span className="badge bg-success-subtle text-success">Today</span>
//                             : a.date}
//                         </td>
//                         <td>{a.time?.slice(0, 5)}</td>
//                         <td>{a.durationMinutes} min</td>
//                         <td><Badge status={a.status} /></td>
//                         <td>
//                           <div className="d-flex gap-1">
//                             <button className="btn btn-sm btn-outline-primary"
//                               onClick={() => openRecord(a)}>Record</button>
//                             <button className="btn btn-sm btn-outline-success"
//                               onClick={() => loadNotes(a)}>Notes</button>
//                             <button className="btn btn-sm btn-outline-warning"
//                               onClick={() => openManage(a)}>Manage</button>
//                           </div>
//                         </td>
//                       </tr>
//                     ))}
//                   </tbody>
//                 </table>
//               </div>
//             )}
//           </div>
//         </div>
//       </div>

//       {/* ══════════════════════════════════════════════════════════
//           MODALS
//       ══════════════════════════════════════════════════════════ */}

//       {/* ── My Profile ── */}
//       {profileModal && (
//         <Modal title="My Profile" onClose={() => setProfileModal(false)}>
//           <table className="table table-bordered table-sm mb-4">
//             <tbody>
//               <tr><td className="fw-semibold" width="35%">Name</td><td>{doctor?.name}</td></tr>
//               <tr><td className="fw-semibold">Department</td><td>{doctor?.department}</td></tr>
//               <tr><td className="fw-semibold">Working Hours</td><td>{doctor?.availabilitySchedule}</td></tr>
//               <tr><td className="fw-semibold">Email</td><td>{doctor?.email}</td></tr>
//             </tbody>
//           </table>
//           <button className="btn btn-primary"
//             onClick={() => { setProfileModal(false); setEditModal(true); }}>
//             Edit Profile
//           </button>
//         </Modal>
//       )}

//       {/* ── Edit Profile ── */}
//       {editModal && (
//         <Modal title="Edit Profile" onClose={() => setEditModal(false)}>
//           {editError && <div className="alert alert-danger">{editError}</div>}
//           <div className="mb-3">
//             <label className="form-label fw-semibold">Full Name</label>
//             <input className="form-control" value={editForm.name || ""}
//               onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))} />
//           </div>
//           <div className="mb-3">
//             <label className="form-label fw-semibold">Department</label>
//             <input className="form-control" value={editForm.department || ""}
//               onChange={e => setEditForm(p => ({ ...p, department: e.target.value }))} />
//           </div>
//           <div className="mb-3">
//             <label className="form-label fw-semibold">Working Hours</label>
//             <input className="form-control" placeholder="e.g. 09:00-17:00"
//               value={editForm.availabilitySchedule || ""}
//               onChange={e => setEditForm(p => ({ ...p, availabilitySchedule: e.target.value }))} />
//           </div>
//           <div className="mb-3">
//             <label className="form-label fw-semibold">Email</label>
//             <input type="email" className="form-control" value={editForm.email || ""}
//               onChange={e => setEditForm(p => ({ ...p, email: e.target.value }))} />
//           </div>
//           <div className="d-flex gap-2">
//             <button className="btn btn-secondary flex-fill" onClick={() => setEditModal(false)}>Cancel</button>
//             <button className="btn btn-primary flex-fill" onClick={saveProfile} disabled={editSaving}>
//               {editSaving ? "Saving..." : "Save Changes"}
//             </button>
//           </div>
//         </Modal>
//       )}

//       {/* ── Patient Record + Vitals ── */}
//       {recordModal && (
//         <Modal title="Patient Record" onClose={() => setRecordModal(null)}>
//           <h6 className="fw-bold mb-1">{recordModal.patient?.patientName}</h6>
//           <p className="text-muted small mb-3">Patient #{recordModal.patient?.patientId}</p>

//           <table className="table table-bordered table-sm mb-4">
//             <tbody>
//               <tr><td className="fw-semibold" width="35%">Date of Birth</td><td>{recordModal.patient?.patientDOB}</td></tr>
//               <tr><td className="fw-semibold">Gender</td><td>{recordModal.patient?.patientGender}</td></tr>
//               <tr><td className="fw-semibold">Phone</td><td>{recordModal.patient?.patientPhoneNumber}</td></tr>
//               <tr><td className="fw-semibold">Status</td><td>{recordModal.patient?.patientStatus}</td></tr>
//               <tr><td className="fw-semibold">Medical History</td><td>{recordModal.patient?.patientMedicalHistory || "None"}</td></tr>
//               <tr><td className="fw-semibold">Appointment</td>
//                 <td>{recordModal.date} at {recordModal.time?.slice(0, 5)} ({recordModal.durationMinutes} min)</td></tr>
//             </tbody>
//           </table>

//           <h6 className="fw-bold mb-3">🩺 Patient Vitals</h6>
//           {vitals === null ? (
//             <p className="text-muted">
//               <span className="spinner-border spinner-border-sm me-2" />Loading vitals...
//             </p>
//           ) : vitals.length === 0 ? (
//             <p className="text-muted">No vitals recorded yet.</p>
//           ) : (
//             vitals.map(v => (
//               <div key={v.vitalId} className="card border-0 shadow-sm mb-2">
//                 <div className="card-body py-2">
//                   <div className="row g-2 mb-1">
//                     <div className="col-3">
//                       <small className="text-muted d-block">Blood Pressure</small>
//                       <span className="fw-semibold">{v.bloodPressure || "—"}</span>
//                     </div>
//                     <div className="col-3">
//                       <small className="text-muted d-block">Temperature</small>
//                       <span className="fw-semibold">{v.temperature ? `${v.temperature} °C` : "—"}</span>
//                     </div>
//                     <div className="col-3">
//                       <small className="text-muted d-block">Pulse Rate</small>
//                       <span className="fw-semibold">{v.pulseRate ? `${v.pulseRate} bpm` : "—"}</span>
//                     </div>
//                     <div className="col-3">
//                       <small className="text-muted d-block">SpO2</small>
//                       <span className="fw-semibold">{v.spo2 ? `${v.spo2}%` : "—"}</span>
//                     </div>
//                   </div>
//                   <small className="text-muted">
//                     🕐 {v.recordedAt ? new Date(v.recordedAt).toLocaleString() : "—"}
//                   </small>
//                 </div>
//               </div>
//             ))
//           )}
//         </Modal>
//       )}

//       {/* ── Medical Notes ── */}
//       {notesModal && (
//         <Modal title={`Notes — ${notesModal.patient?.patientName}`} onClose={() => setNotesModal(null)}>
//           <div className="mb-4">
//             <label className="form-label fw-semibold">Add New Note</label>
//             <textarea className="form-control mb-2" rows={3}
//               placeholder="Write your clinical note here..."
//               value={newNote} onChange={e => setNewNote(e.target.value)} />
//             <button className="btn btn-primary btn-sm" onClick={addNote}
//               disabled={noteBusy || !newNote.trim()}>
//               {noteBusy ? "Saving..." : "Save Note"}
//             </button>
//           </div>

//           <hr />

//           {notesModal.notes === null ? (
//             <p className="text-muted text-center">Loading...</p>
//           ) : notesModal.notes.length === 0 ? (
//             <p className="text-muted text-center">No notes yet for this patient.</p>
//           ) : (
//             notesModal.notes.map(n => (
//               <div key={n.noteId} className="card border-0 shadow-sm mb-2">
//                 <div className="card-body py-2">
//                   {editingNote?.noteId === n.noteId ? (
//                     <>
//                       <textarea className="form-control form-control-sm mb-2" rows={2}
//                         value={editingNote.text}
//                         onChange={e => setEditingNote(p => ({ ...p, text: e.target.value }))} />
//                       <div className="d-flex gap-2">
//                         <button className="btn btn-primary btn-sm" onClick={updateNote} disabled={noteBusy}>
//                           {noteBusy ? "Saving..." : "Save"}
//                         </button>
//                         <button className="btn btn-secondary btn-sm"
//                           onClick={() => setEditingNote(null)}>Cancel</button>
//                       </div>
//                     </>
//                   ) : (
//                     <>
//                       <p className="mb-1">{n.note}</p>
//                       <div className="d-flex justify-content-between align-items-center">
//                         <small className="text-muted">
//                           {n.doctorName} · {n.createdAt ? new Date(n.createdAt).toLocaleString() : ""}
//                         </small>
//                         <div className="d-flex gap-1">
//                           <button className="btn btn-sm btn-outline-primary"
//                             onClick={() => setEditingNote({ noteId: n.noteId, text: n.note })}>Edit</button>
//                           <button className="btn btn-sm btn-outline-danger"
//                             onClick={() => removeNote(n.noteId)}>Delete</button>
//                         </div>
//                       </div>
//                     </>
//                   )}
//                 </div>
//               </div>
//             ))
//           )}
//         </Modal>
//       )}

//       {/* ── Manage Appointment ── */}
//       {manageModal && (
//         <Modal title="Manage Appointment" onClose={() => setManageModal(null)}>

//           {/* Appointment summary */}
//           <div className="card border-0 bg-light mb-3">
//             <div className="card-body py-2">
//               <p className="fw-semibold mb-1">{manageModal.patient?.patientName}</p>
//               <p className="text-muted small mb-2">
//                 📅 {manageModal.date} &nbsp;·&nbsp;
//                 🕐 {manageModal.time?.slice(0, 5)} &nbsp;·&nbsp;
//                 ⏱ {manageModal.durationMinutes} min
//               </p>
//               <Badge status={manageModal.status} />
//             </div>
//           </div>

//           {/* Warning for past appointments */}
//           {manageModal.date < today && (
//             <div className="alert alert-warning py-2">
//               ⚠️ Past appointment — Rescheduling is not allowed.
//             </div>
//           )}

//           {/* Status buttons */}
//           <div className="mb-3">
//             <label className="form-label fw-semibold">Change Status To</label>
//             <div className="d-flex gap-2 flex-wrap">
//               {["COMPLETED", "CANCELLED", "RESCHEDULED"].map(s => {
//                 const disabled =
//                   (s === "RESCHEDULED" && manageModal.date < today) ||
//                   (s === "COMPLETED"   && !isAppointmentPast(manageModal));
//                 return (
//                   <button key={s}
//                     className={`btn btn-sm ${newStatus === s ? "btn-primary" : "btn-outline-secondary"}`}
//                     disabled={disabled}
//                     onClick={() => { if (!disabled) setNewStatus(s); }}
//                     style={{ opacity: disabled ? 0.4 : 1 }}>
//                     {s}
//                   </button>
//                 );
//               })}
//             </div>
//             {!isAppointmentPast(manageModal) && (
//               <small className="text-muted mt-1 d-block">
//                 ℹ️ COMPLETED available after appointment ends
//                 ({manageModal.time?.slice(0, 5)}, {manageModal.durationMinutes} min).
//               </small>
//             )}
//           </div>

//           {/* New date/time for reschedule */}
//           {newStatus === "RESCHEDULED" && (
//             <div className="row g-2 mb-3">
//               <div className="col-6">
//                 <label className="form-label fw-semibold">
//                   New Date <span className="text-danger">*</span>
//                 </label>
//                 <input type="date" className="form-control form-control-sm"
//                   min={today} value={reDate} onChange={e => setReDate(e.target.value)} />
//               </div>
//               <div className="col-6">
//                 <label className="form-label fw-semibold">
//                   New Time <span className="text-danger">*</span>
//                 </label>
//                 <input type="time" className="form-control form-control-sm"
//                   value={reTime} onChange={e => setReTime(e.target.value)} />
//               </div>
//             </div>
//           )}

//           {/* Reason field */}
//           {(newStatus === "CANCELLED" || newStatus === "RESCHEDULED") && (
//             <div className="mb-3">
//               <label className="form-label fw-semibold">
//                 Reason <span className="text-danger">*</span>
//               </label>
//               <textarea className="form-control" rows={3}
//                 placeholder={newStatus === "CANCELLED"
//                   ? "e.g. Doctor unavailable due to emergency..."
//                   : "e.g. Rescheduling due to prior commitment..."}
//                 value={reason} onChange={e => setReason(e.target.value)} />
//               <small className="text-muted">Receptionists will be notified with this reason.</small>
//             </div>
//           )}

//           {/* Confirm button */}
//           <button className="btn btn-primary w-100" onClick={saveStatus}
//             disabled={
//               saving || !newStatus ||
//               ((newStatus === "CANCELLED" || newStatus === "RESCHEDULED") && !reason.trim()) ||
//               (newStatus === "RESCHEDULED" && (!reDate || !reTime))
//             }>
//             {saving ? "Updating..." : "Confirm Update"}
//           </button>
//         </Modal>
//       )}

//     </div>
//   );
// }