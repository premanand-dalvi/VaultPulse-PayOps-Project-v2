import React, { useEffect, useState } from "react";
import "./index.css";
import {
  fetchTransactions,
  fetchTelemetry,
  submitTransaction,
  updateTxnStatus,
  deleteTransaction,
  getUserProfile,
  loginUser,
  signupUser,
  logoutUser,
  startFreshGuestSession,
} from "./api/paymentApi";

const App = () => {
  const [profile, setProfile] = useState(() => getUserProfile());
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login"); // "login" | "signup" | "profile"
  const [authForm, setAuthForm] = useState({ name: "", email: "", role: "DevOps & PayOps Analyst" });

  const [txns, setTxns] = useState([]);
  const [stats, setStats] = useState({
    totalCount: 0,
    settled: 0,
    heldFraud: 0,
    retryQueue: 0,
    totalVolumeInr: 0,
    avgLatencyMs: 0,
  });
  const [form, setForm] = useState({
    merchantName: "",
    paymentRail: "UPI-Instant",
    amountInr: 4500,
    bankRegion: "Mumbai-AZ1",
    latencyMs: 140,
  });

  const refresh = async () => {
    try {
      const [list, telemetry] = await Promise.all([fetchTransactions(), fetchTelemetry()]);
      setTxns(list);
      setStats(telemetry);
    } catch (e) {
      console.error("Gateway sync error:", e);
    }
  };

  useEffect(() => {
    refresh();
  }, [profile.workspaceId]);

  const handleRouteTxn = async (e) => {
    e.preventDefault();
    if (!form.merchantName.trim()) return;
    await submitTransaction({
      ...form,
      amountInr: Number(form.amountInr),
      latencyMs: Number(form.latencyMs),
    });
    setForm({ ...form, merchantName: "" });
    refresh();
  };

  const handleAuthSubmit = (e) => {
    e.preventDefault();
    if (!authForm.email.trim()) return;
    const updated =
      authMode === "signup"
        ? signupUser(authForm)
        : loginUser(authForm);
    setProfile(updated);
    setAuthOpen(false);
    setAuthForm({ name: "", email: "", role: "DevOps & PayOps Analyst" });
  };

  const handleFreshSession = () => {
    const fresh = startFreshGuestSession();
    setProfile(fresh);
    setAuthOpen(false);
  };

  const handleLogout = () => {
    const guest = logoutUser();
    setProfile(guest);
    setAuthOpen(false);
  };

  return (
    <div className="shell">
      <header className="header">
        <div className="logo-box">
          <div className="logo-icon">₹</div>
          <div>
            <h1>VaultPulse PayOps</h1>
            <p>High-Availability UPI &amp; Payment Gateway Switching + Fraud Scoring Engine</p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <div className="live-pill">
            ● {profile.name} ({profile.workspaceId})
          </div>
          <button
            type="button"
            className="act"
            onClick={() => {
              setAuthMode("profile");
              setAuthOpen(true);
            }}
          >
            Profile
          </button>
          <button
            type="button"
            className="act"
            onClick={() => {
              setAuthMode("login");
              setAuthOpen(true);
            }}
          >
            {profile.isAuthenticated ? "Switch Account" : "Login / Sign Up"}
          </button>
          <button type="button" className="act" onClick={handleFreshSession}>
            New Session
          </button>
        </div>
      </header>

      {authOpen && (
        <div className="card" style={{ marginBottom: "18px", border: "1px solid #475569" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
            <div style={{ display: "flex", gap: "8px" }}>
              <button type="button" className="act" onClick={() => setAuthMode("profile")}>Profile</button>
              <button type="button" className="act" onClick={() => setAuthMode("login")}>Login</button>
              <button type="button" className="act" onClick={() => setAuthMode("signup")}>Sign Up</button>
            </div>
            <button type="button" className="act act-del" onClick={() => setAuthOpen(false)}>Close</button>
          </div>

          {authMode === "profile" ? (
            <div>
              <div className="card-head">Operator Profile &amp; Isolated Workspace</div>
              <p className="mono" style={{ margin: "6px 0" }}>Name: {profile.name}</p>
              <p className="mono" style={{ margin: "6px 0" }}>Email: {profile.email}</p>
              <p className="mono" style={{ margin: "6px 0" }}>Role: {profile.role}</p>
              <p className="mono" style={{ margin: "6px 0" }}>Workspace ID: {profile.workspaceId}</p>
              <div style={{ display: "flex", gap: "10px", marginTop: "12px", flexWrap: "wrap" }}>
                <button type="button" className="act" onClick={handleFreshSession}>Start Fresh Isolated Session</button>
                {profile.isAuthenticated && (
                  <button type="button" className="act act-del" onClick={handleLogout}>Logout</button>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleAuthSubmit}>
              <div className="card-head">
                {authMode === "signup" ? "Create Operator Account (Separate Ledger)" : "Sign In to Operator Workspace"}
              </div>
              <div className="field">
                <label>Full Name</label>
                <input
                  className="input"
                  placeholder="e.g. Premanand Dalavi"
                  value={authForm.name}
                  onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Email Address</label>
                <input
                  type="email"
                  className="input"
                  placeholder="name@example.com"
                  value={authForm.email}
                  onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                  required
                />
              </div>
              {authMode === "signup" && (
                <div className="field">
                  <label>Role</label>
                  <input
                    className="input"
                    value={authForm.role}
                    onChange={(e) => setAuthForm({ ...authForm, role: e.target.value })}
                  />
                </div>
              )}
              <button className="btn-submit" type="submit">
                {authMode === "signup" ? "Sign Up & Open Workspace" : "Login & Load Workspace"}
              </button>
            </form>
          )}
        </div>
      )}

      <section className="kpis">
        <div className="kpi"><div className="kpi-title">Processed Volume</div><div className="kpi-num" style={{ color: "#fbbf24" }}>₹{stats.totalVolumeInr.toLocaleString("en-IN")}</div></div>
        <div className="kpi"><div className="kpi-title">Settled Txns</div><div className="kpi-num" style={{ color: "#34d399" }}>{stats.settled}</div></div>
        <div className="kpi"><div className="kpi-title">Fraud Hold</div><div className="kpi-num" style={{ color: "#f87171" }}>{stats.heldFraud}</div></div>
        <div className="kpi"><div className="kpi-title">Retry Queue</div><div className="kpi-num" style={{ color: "#818cf8" }}>{stats.retryQueue}</div></div>
        <div className="kpi"><div className="kpi-title">Avg Switch Latency</div><div className="kpi-num">{stats.avgLatencyMs} ms</div></div>
      </section>

      <div className="grid">
        <div className="card">
          <div className="card-head">Simulate Live Payment Switch</div>
          <form onSubmit={handleRouteTxn}>
            <div className="field">
              <label>Merchant / Partner App</label>
              <input className="input" placeholder="e.g. Swiggy-UPI-Node" value={form.merchantName}
                onChange={(e) => setForm({ ...form, merchantName: e.target.value })} required />
            </div>
            <div className="field">
              <label>Payment Rail</label>
              <select className="input" value={form.paymentRail}
                onChange={(e) => setForm({ ...form, paymentRail: e.target.value })}>
                <option value="UPI-Instant">UPI-Instant (NPCI Real-Time)</option>
                <option value="IMPS-Core">IMPS-Core Banking</option>
                <option value="Card-3DS">Card-3DS Gateway</option>
                <option value="NEFT-Batch">NEFT-Batch Settlement</option>
              </select>
            </div>
            <div className="field">
              <label>Transaction Amount (INR ₹)</label>
              <input type="number" className="input mono" value={form.amountInr}
                onChange={(e) => setForm({ ...form, amountInr: e.target.value })} required />
            </div>
            <div className="field">
              <label>AWS Routing Zone</label>
              <select className="input" value={form.bankRegion}
                onChange={(e) => setForm({ ...form, bankRegion: e.target.value })}>
                <option value="Mumbai-AZ1">ap-south-1a (Mumbai Primary)</option>
                <option value="Mumbai-AZ2">ap-south-1b (Mumbai Failover)</option>
                <option value="Hyderabad-DR">ap-south-2 (Hyderabad DR)</option>
              </select>
            </div>
            <div className="field">
              <label>Bank API Latency: {form.latencyMs} ms</label>
              <input type="range" min="40" max="1200" style={{ width: "100%" }} value={form.latencyMs}
                onChange={(e) => setForm({ ...form, latencyMs: e.target.value })} />
            </div>
            <button className="btn-submit" type="submit">Route &amp; Score Transaction</button>
          </form>
        </div>

        <div className="card">
          <div className="card-head">Real-Time Settlement Ledger (PostgreSQL Persistent)</div>
          <table>
            <thead>
              <tr>
                <th>Txn Ref &amp; Merchant</th>
                <th>Rail &amp; Zone</th>
                <th>Amount</th>
                <th>Risk / Latency</th>
                <th>Status</th>
                <th>Ops Control</th>
              </tr>
            </thead>
            <tbody>
              {txns.map((t) => (
                <tr key={t.id}>
                  <td>
                    <div className="mono" style={{ fontWeight: 700, color: "#fbbf24" }}>{t.txnRef}</div>
                    <div>{t.merchantName}</div>
                  </td>
                  <td className="mono" style={{ fontSize: "12px" }}>{t.paymentRail}<br /><span style={{ color: "#94a3b8" }}>{t.bankRegion}</span></td>
                  <td className="mono" style={{ fontWeight: 700 }}>₹{Number(t.amountInr).toLocaleString("en-IN")}</td>
                  <td className="mono">{t.riskScore}/100 • {t.latencyMs}ms</td>
                  <td><span className={`tag tag-${t.settlementStatus}`}>{t.settlementStatus}</span></td>
                  <td>
                    <button className="act" onClick={() => updateTxnStatus(t.id, "SETTLED").then(refresh)}>Settle</button>
                    <button className="act" onClick={() => updateTxnStatus(t.id, "HELD_FRAUD").then(refresh)}>Hold</button>
                    <button className="act act-del" onClick={() => deleteTransaction(t.id).then(refresh)}>Del</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default App;
