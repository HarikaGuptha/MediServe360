import { Link } from "react-router-dom";
import TopNavbar from "../common/TopNavbar";
import { useEffect, useState } from "react";
import axios from "axios";

const BASE = "http://localhost:9002";

const navLinks = [
  { to: "/patient",     label: "Patients",     icon: "🧾" },
  { to: "/appointment", label: "Appointments", icon: "📅" },
  { to: "/doctor",      label: "Doctors",      icon: "👨‍⚕️" },
];

const quickActions = [
  { to: "/patient/add",     label: "Add Patient",      icon: "➕", color: "primary" },
  { to: "/appointment/add", label: "Book Appointment", icon: "📅", color: "success" },
  { to: "/doctor/display",  label: "View Doctors",     icon: "👨‍⚕️", color: "dark"    },
];

// Real notifications fetched from backend 
function RecentNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading,       setLoading]       = useState(true);

  const ICONS = {
    CANCELLATION: "❌",
    RESCHEDULE:   "🔄",
    APPOINTMENT:  "📅",
  };

  useEffect(() => {
    const token  = localStorage.getItem("token");
    const userId = localStorage.getItem("userId");
    if (!userId) { setLoading(false); return; }

    axios.get(`${BASE}/notification/user/${userId}`, {
      headers: { Authorization: "Bearer " + token },
    })
      .then(res => setNotifications((res.data || []).slice(0, 3)))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="text-center text-muted py-4">
      <div className="spinner-border spinner-border-sm me-2" />Loading...
    </div>
  );

  if (notifications.length === 0) return (
    <div className="text-center text-muted py-4">
      <i className="bi bi-bell-slash d-block fs-4 mb-2"></i>
      No notifications yet
    </div>
  );

  return (
    <ul className="list-group list-group-flush">
      {notifications.map(n => (
        <li key={n.notificationID}
          className="list-group-item border-0 py-3 px-3 d-flex gap-2 align-items-start">
          <span style={{ fontSize: 18, flexShrink: 0 }}>
            {ICONS[n.category] || "🔔"}
          </span>
          <div style={{ flex: 1 }}>
            <p className="mb-1 small text-muted" style={{ lineHeight: 1.4 }}>
              {n.message}
            </p>
            <div className="d-flex align-items-center gap-2">
              {n.status === "UNREAD" && (
                <span className="badge bg-danger" style={{ fontSize: 9 }}>NEW</span>
              )}
              <small className="text-muted" style={{ fontSize: 10 }}>
                {n.createdDate ? new Date(n.createdDate).toLocaleString() : ""}
              </small>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

// Main Dashboard
export default function ReceptionistDD() {
  const userName            = localStorage.getItem("userName") || "User";
  const [stats,   setStats] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    axios.get(`${BASE}/api/dashboard/reception`, {
      headers: { Authorization: "Bearer " + token },
    })
      .then(res => {
        const d = res.data;
        setStats([
          { label: "Total Patients",     value: d.totalPatients,     icon: "👥", color: "primary", pos: true },
          { label: "Appointments Today", value: d.appointmentsToday, icon: "📅", color: "success", pos: true },
          { label: "Total Doctors",      value: d.totalDoctors,      icon: "👨‍⚕️", color: "warning", pos: true },
          { label: "Completed Today",    value: d.completedToday,    icon: "✅", color: "info",    pos: true },
        ]);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-vh-100 bg-light">
      <TopNavbar />

      <div className="container-fluid px-4 py-4">

        {}
        <div className="rounded-3 p-4 mb-4 text-white"
          style={{
            background: "linear-gradient(135deg, rgba(13,110,253,0.85), rgba(10,88,202,0.85))",
            backdropFilter: "blur(10px)",
            border: "1px solid rgba(255,255,255,0.2)",
            boxShadow: "0 8px 30px rgba(0,0,0,0.15)",
          }}>
          <h4 className="mb-1">👋 Welcome back, {userName}!</h4>
          <p className="mb-0" style={{ opacity: 0.9 }}>Reception Dashboard · MediServe 360</p>
        </div>

        {}
        {loading ? (
          <p className="text-muted">Loading dashboard...</p>
        ) : (
          <div className="row g-3 mb-4">
            {stats.map(s => (
              <div className="col-12 col-sm-6 col-xl-3" key={s.label}>
                <div className={`card border-0 shadow-sm border-start border-4 border-${s.color}`}>
                  <div className="card-body d-flex align-items-center gap-3">
                    <div
                      className={`bg-${s.color} bg-opacity-10 rounded-3 d-flex align-items-center justify-content-center`}
                      style={{ width: 52, height: 52, fontSize: "1.4rem" }}>
                      {s.icon}
                    </div>
                    <div>
                      <p className="text-muted small mb-1 text-uppercase fw-semibold"
                        style={{ fontSize: "0.7rem" }}>
                        {s.label}
                      </p>
                      <h5 className="fw-bold mb-1">{s.value}</h5>
                      <span className={`small text-${s.pos ? "success" : "danger"}`}>
                        {s.pos ? "▲" : "▼"} Live
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {}
        <div className="row g-3">

          {}
          <div className="col-12 col-lg-8">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-header bg-white border-bottom py-3">
                <h6 className="fw-bold mb-0">⬡ Modules</h6>
              </div>
              <div className="card-body">
                <div className="row g-3">
                  {navLinks.map(link => (
                    <div className="col-6 col-sm-4 col-md-3" key={link.to}>
                      <Link to={link.to}
                        className="btn btn-outline-dark w-100 py-3 d-flex flex-column align-items-center gap-2 text-center hover-card"
                        style={{ borderRadius: 10 }}>
                        <span style={{ fontSize: "1.6rem" }}>{link.icon}</span>
                        <span className="small fw-semibold">{link.label}</span>
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {}
          <div className="col-12 col-lg-4">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-header bg-white border-bottom py-3 d-flex justify-content-between align-items-center">
                <h6 className="fw-bold mb-0">🔔 Recent Notifications</h6>
                <Link to="/notification"
                  className="btn btn-sm btn-outline-primary" style={{ fontSize: 11 }}>
                  View all
                </Link>
              </div>
              <div className="card-body p-0">
                <RecentNotifications />
              </div>
            </div>
          </div>

        </div>

        {}
        <div className="card border-0 shadow-sm mt-4">
          <div className="card-header bg-white border-bottom">
            <h6 className="fw-bold mb-0">⚡ Quick Actions</h6>
          </div>
          <div className="card-body d-flex flex-wrap gap-2">
            {quickActions.map(btn => (
              <Link key={btn.to} to={btn.to} className={`btn btn-${btn.color}`}>
                {btn.icon} {btn.label}
              </Link>
            ))}
          </div>
        </div>

      </div>

      <style>{`
        .hover-card { transition: all 0.25s ease; }
        .hover-card:hover { transform: translateY(-4px); box-shadow: 0 8px 20px rgba(0,0,0,0.15); }
      `}</style>
    </div>
  );
}
