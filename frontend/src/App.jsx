import React, { useEffect, useMemo, useState } from "react";
import "./index.css";
import {
  getActiveSession,
  loginAccount,
  signupAccount,
  logoutAccount,
  fetchPgUnits,
  addPgUnit,
  updatePgUnit,
  deletePgUnit,
  payUnitRent,
  requestUnitLeave,
  fetchPgMessages,
  sendPgMessage,
  resolvePgMessage,
  fetchPgSummary,
} from "./api/paymentApi";

const INITIAL_SEED_UNITS = [
  {
    buildingName: "Apex Residency",
    floorName: "Floor 1",
    roomNumber: "101",
    bedCode: "Bed-A",
    tenantName: "Rohan Deshmukh",
    tenantEmail: "rohan@resident.in",
    tenantPhone: "9822011001",
    monthlyRentInr: 8000,
    rentStatus: "PAID",
    occupancyStatus: "OCCUPIED",
    leaveRequestNote: "",
  },
  {
    buildingName: "Apex Residency",
    floorName: "Floor 1",
    roomNumber: "101",
    bedCode: "Bed-B",
    tenantName: "",
    tenantEmail: "",
    tenantPhone: "",
    monthlyRentInr: 8000,
    rentStatus: "PENDING",
    occupancyStatus: "VACANT",
    leaveRequestNote: "",
  },
  {
    buildingName: "Apex Residency",
    floorName: "Floor 2",
    roomNumber: "201",
    bedCode: "Bed-A",
    tenantName: "Ananya Kulkarni",
    tenantEmail: "ananya@resident.in",
    tenantPhone: "9822011002",
    monthlyRentInr: 9500,
    rentStatus: "PENDING",
    occupancyStatus: "LEAVE_REQUESTED",
    leaveRequestNote: "Relocating to hometown next month",
  },
  {
    buildingName: "Apex Residency",
    floorName: "Floor 2",
    roomNumber: "202",
    bedCode: "Bed-A",
    tenantName: "Siddharth Patil",
    tenantEmail: "siddharth@resident.in",
    tenantPhone: "9822011003",
    monthlyRentInr: 9000,
    rentStatus: "PENDING",
    occupancyStatus: "OCCUPIED",
    leaveRequestNote: "",
  },
];

const App = () => {
  const [user, setUser] = useState(() => getActiveSession());
  const [authTab, setAuthTab] = useState("login"); // "login" | "signup"
  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    role: "CUSTOMER",
    roomNumber: "101",
    bedCode: "Bed-A",
  });
  const [authError, setAuthError] = useState("");

  const [units, setUnits] = useState([]);
  const [messages, setMessages] = useState([]);
  const [summary, setSummary] = useState({
    totalBeds: 0,
    occupiedBeds: 0,
    vacantBeds: 0,
    leaveRequests: 0,
    collectedRentInr: 0,
    pendingRentInr: 0,
    openTickets: 0,
  });

  const [selectedBuilding, setSelectedBuilding] = useState("ALL");
  const [selectedUnitId, setSelectedUnitId] = useState(null);
  const [editForm, setEditForm] = useState(null);

  const [newUnitForm, setNewUnitForm] = useState({
    buildingName: "Apex Residency",
    floorName: "Floor 1",
    roomNumber: "103",
    bedCode: "Bed-A",
    tenantName: "",
    tenantEmail: "",
    tenantPhone: "",
    monthlyRentInr: 8500,
    rentStatus: "PENDING",
    occupancyStatus: "VACANT",
  });

  const [customerNote, setCustomerNote] = useState({
    category: "MESSAGE",
    content: "",
    leaveReason: "",
  });
  const [replyDrafts, setReplyDrafts] = useState({});

  const loadWorkspaceData = async () => {
    try {
      let [unitList, msgList, sumData] = await Promise.all([
        fetchPgUnits(),
        fetchPgMessages(),
        fetchPgSummary(),
      ]);

      if (!Array.isArray(unitList) || unitList.length === 0) {
        for (const seed of INITIAL_SEED_UNITS) {
          await addPgUnit(seed);
        }
        [unitList, msgList, sumData] = await Promise.all([
          fetchPgUnits(),
          fetchPgMessages(),
          fetchPgSummary(),
        ]);
      }

      setUnits(unitList);
      setMessages(msgList);
      setSummary(sumData);

      if (unitList.length > 0) {
        const activeId = selectedUnitId && unitList.some((u) => u.id === selectedUnitId)
          ? selectedUnitId
          : unitList[0].id;
        setSelectedUnitId(activeId);
        const found = unitList.find((u) => u.id === activeId);
        if (found) setEditForm({ ...found });
      }
    } catch (err) {
      console.error("PG sync error:", err);
    }
  };

  useEffect(() => {
    if (user) {
      loadWorkspaceData();
    }
  }, [user]);

  const buildings = useMemo(() => {
    const names = Array.from(new Set(units.map((u) => u.buildingName).filter(Boolean)));
    return ["ALL", ...names];
  }, [units]);

  const filteredUnits = useMemo(() => {
    if (selectedBuilding === "ALL") return units;
    return units.filter((u) => u.buildingName === selectedBuilding);
  }, [units, selectedBuilding]);

  const roomGroups = useMemo(() => {
    const map = new Map();
    for (const u of filteredUnits) {
      const key = `${u.buildingName || "Building"} | ${u.floorName || "Floor"} | Room ${u.roomNumber}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          buildingName: u.buildingName,
          floorName: u.floorName,
          roomNumber: u.roomNumber,
          beds: [],
        });
      }
      map.get(key).beds.push(u);
    }
    return Array.from(map.values());
  }, [filteredUnits]);

  const selectedUnit = useMemo(
    () => units.find((u) => u.id === selectedUnitId) || null,
    [units, selectedUnitId]
  );

  const myUnit = useMemo(() => {
    if (!user || user.role !== "CUSTOMER") return null;
    const byEmail = units.find(
      (u) => u.tenantEmail && u.tenantEmail.toLowerCase() === user.email.toLowerCase()
    );
    if (byEmail) return byEmail;
    return units.find((u) => String(u.roomNumber) === String(user.roomNumber)) || units[0] || null;
  }, [units, user]);

  const handleSelectUnit = (unit) => {
    setSelectedUnitId(unit.id);
    setEditForm({ ...unit });
  };

  const handleAuthSubmit = (e) => {
    e.preventDefault();
    setAuthError("");
    if (!authForm.email.trim()) {
      setAuthError("Please enter an email address.");
      return;
    }
    const logged =
      authTab === "signup" ? signupAccount(authForm) : loginAccount(authForm);
    setUser(logged);
  };

  const handleQuickDemo = (roleType) => {
    if (roleType === "ADMIN") {
      setUser(
        loginAccount({
          name: "Owner Admin",
          email: "owner@vaultpulse.in",
          role: "ADMIN",
        })
      );
    } else {
      setUser(
        loginAccount({
          name: "Rohan Deshmukh",
          email: "rohan@resident.in",
          role: "CUSTOMER",
          roomNumber: "101",
          bedCode: "Bed-A",
        })
      );
    }
  };

  const handleSaveUnitEdit = async (e) => {
    e.preventDefault();
    if (!editForm || !editForm.id) return;
    await updatePgUnit(editForm.id, {
      ...editForm,
      monthlyRentInr: Number(editForm.monthlyRentInr),
    });
    await loadWorkspaceData();
  };

  const handleAddUnit = async (e) => {
    e.preventDefault();
    if (!newUnitForm.roomNumber.trim() || !newUnitForm.bedCode.trim()) return;
    await addPgUnit({
      ...newUnitForm,
      monthlyRentInr: Number(newUnitForm.monthlyRentInr),
      occupancyStatus:
        newUnitForm.tenantName && newUnitForm.tenantName.trim()
          ? newUnitForm.occupancyStatus
          : "VACANT",
    });
    setNewUnitForm({
      ...newUnitForm,
      bedCode: "Bed-B",
      tenantName: "",
      tenantEmail: "",
      tenantPhone: "",
    });
    await loadWorkspaceData();
  };

  const handleDeleteUnit = async (id) => {
    await deletePgUnit(id);
    await loadWorkspaceData();
  };

  const handleCustomerPayRent = async (unit) => {
    await payUnitRent(unit.id, {
      payerName: user.name,
      payerEmail: user.email,
    });
    await loadWorkspaceData();
  };

  const handleCustomerLeave = async (e) => {
    e.preventDefault();
    if (!myUnit) return;
    await requestUnitLeave(myUnit.id, {
      reason: customerNote.leaveReason || "Customer requested room leave via app",
    });
    setCustomerNote({ ...customerNote, leaveReason: "" });
    await loadWorkspaceData();
  };

  const handleCustomerMessage = async (e) => {
    e.preventDefault();
    if (!customerNote.content.trim()) return;
    await sendPgMessage({
      senderRole: user.role,
      senderName: user.name,
      senderEmail: user.email,
      roomNumber: myUnit ? `${myUnit.roomNumber} (${myUnit.bedCode})` : user.roomNumber || "General",
      category: customerNote.category,
      content: customerNote.content.trim(),
      status: "OPEN",
    });
    setCustomerNote({ ...customerNote, content: "" });
    await loadWorkspaceData();
  };

  const handleResolveMessage = async (id) => {
    const replyText = replyDrafts[id] || "Acknowledged & resolved by PG Admin.";
    await resolvePgMessage(id, replyText);
    await loadWorkspaceData();
  };

  if (!user) {
    return (
      <div className="shell">
        <header className="header">
          <div className="logo-box">
            <div className="logo-icon">🏢</div>
            <div>
              <h1>VaultPulse PG &amp; Building Ops</h1>
              <p>Owner Admin Building Control + Resident Rent, Leave &amp; Direct Desk</p>
            </div>
          </div>
          <div className="live-pill">● Role Access: Owner Admin &amp; Resident Portal</div>
        </header>

        <div className="grid" style={{ maxWidth: "920px", margin: "24px auto" }}>
          <div className="card">
            <div style={{ display: "flex", gap: "10px", marginBottom: "16px" }}>
              <button
                type="button"
                className="act"
                onClick={() => setAuthTab("login")}
              >
                Login
              </button>
              <button
                type="button"
                className="act"
                onClick={() => setAuthTab("signup")}
              >
                Sign Up
              </button>
            </div>

            <div className="card-head">
              {authTab === "login" ? "Sign In to PG Portal" : "Create Account (Owner / Customer)"}
            </div>

            {authError && (
              <p style={{ color: "#f87171", fontWeight: 600, marginBottom: "10px" }}>{authError}</p>
            )}

            <form onSubmit={handleAuthSubmit}>
              <div className="field">
                <label>Full Name</label>
                <input
                  className="input"
                  placeholder="Enter your name"
                  value={authForm.name}
                  onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                />
              </div>

              <div className="field">
                <label>Email Address</label>
                <input
                  type="email"
                  className="input"
                  placeholder="owner@vaultpulse.in or resident@pg.in"
                  value={authForm.email}
                  onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                  required
                />
              </div>

              {authTab === "signup" && (
                <>
                  <div className="field">
                    <label>Account Type</label>
                    <select
                      className="input"
                      value={authForm.role}
                      onChange={(e) => setAuthForm({ ...authForm, role: e.target.value })}
                    >
                      <option value="CUSTOMER">Customer / Resident (Pay Rent, Leave, Chat)</option>
                      <option value="ADMIN">Owner / Building Admin (Full Room &amp; Bed Control)</option>
                    </select>
                  </div>
                  {authForm.role === "CUSTOMER" && (
                    <div className="field">
                      <label>Room &amp; Bed</label>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <input
                          className="input"
                          placeholder="Room No (e.g. 101)"
                          value={authForm.roomNumber}
                          onChange={(e) => setAuthForm({ ...authForm, roomNumber: e.target.value })}
                        />
                        <input
                          className="input"
                          placeholder="Bed (e.g. Bed-A)"
                          value={authForm.bedCode}
                          onChange={(e) => setAuthForm({ ...authForm, bedCode: e.target.value })}
                        />
                      </div>
                    </div>
                  )}
                </>
              )}

              <button className="btn-submit" type="submit">
                {authTab === "login" ? "Continue to Dashboard" : "Sign Up & Enter"}
              </button>
            </form>
          </div>

          <div className="card">
            <div className="card-head">Instant Role Preview (1-Click)</div>
            <p style={{ color: "#94a3b8", lineHeight: 1.5 }}>
              <strong>Owner (Admin):</strong> Visual building map, click any room/bed to edit tenant/rent/status, add or delete beds, view rent paid/pending, leave requests, complaints, and direct messages.
            </p>
            <p style={{ color: "#94a3b8", lineHeight: 1.5 }}>
              <strong>Customer (User):</strong> View room &amp; bed details, pay monthly rent on app, submit room leave request, raise complaint/feedback, and message the owner directly.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "16px" }}>
              <button
                type="button"
                className="btn-submit"
                onClick={() => handleQuickDemo("ADMIN")}
              >
                Enter as Owner (Admin)
              </button>
              <button
                type="button"
                className="act"
                style={{ padding: "10px 14px" }}
                onClick={() => handleQuickDemo("CUSTOMER")}
              >
                Enter as Customer (Resident)
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="shell">
      <header className="header">
        <div className="logo-box">
          <div className="logo-icon">🏢</div>
          <div>
            <h1>VaultPulse PG &amp; Building Ops</h1>
            <p>
              Logged in as <strong>{user.name}</strong> ({user.role}) • {user.email}
            </p>
          </div>
        </div>
        <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
          <span className="live-pill">
            ● {user.role === "ADMIN" ? "Owner Control Mode" : `Room ${myUnit ? myUnit.roomNumber : user.roomNumber}`}
          </span>
          <button
            type="button"
            className="act act-del"
            onClick={() => {
              logoutAccount();
              setUser(null);
            }}
          >
            Logout
          </button>
        </div>
      </header>

      <section className="kpis">
        <div className="kpi">
          <div className="kpi-title">Total Beds</div>
          <div className="kpi-num">{summary.totalBeds}</div>
        </div>
        <div className="kpi">
          <div className="kpi-title">Occupied / Booked</div>
          <div className="kpi-num" style={{ color: "#34d399" }}>{summary.occupiedBeds}</div>
        </div>
        <div className="kpi">
          <div className="kpi-title">Vacant Beds</div>
          <div className="kpi-num" style={{ color: "#fbbf24" }}>{summary.vacantBeds}</div>
        </div>
        <div className="kpi">
          <div className="kpi-title">Rent Collected</div>
          <div className="kpi-num" style={{ color: "#34d399" }}>
            ₹{Number(summary.collectedRentInr || 0).toLocaleString("en-IN")}
          </div>
        </div>
        <div className="kpi">
          <div className="kpi-title">Rent Pending / Open Alerts</div>
          <div className="kpi-num" style={{ color: "#f87171" }}>
            ₹{Number(summary.pendingRentInr || 0).toLocaleString("en-IN")} ({summary.openTickets})
          </div>
        </div>
      </section>

      {user.role === "ADMIN" ? (
        <>
          <div className="card" style={{ marginBottom: "18px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "12px" }}>
              <div className="card-head" style={{ margin: 0 }}>
                Interactive Building &amp; Room Visual Explorer (Click Any Room/Bed to Inspect or Edit)
              </div>
              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                {buildings.map((b) => (
                  <button
                    key={b}
                    type="button"
                    className="act"
                    onClick={() => setSelectedBuilding(b)}
                  >
                    {b === "ALL" ? "All Buildings" : b}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "12px" }}>
              {roomGroups.map((room) => (
                <div
                  key={room.key}
                  className="card"
                  style={{ padding: "14px", border: "1px solid #334155" }}
                >
                  <div className="mono" style={{ fontWeight: 700, color: "#fbbf24", marginBottom: "4px" }}>
                    {room.buildingName} • {room.floorName}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: "16px", marginBottom: "8px" }}>
                    Room {room.roomNumber} ({room.beds.length} Beds)
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    {room.beds.map((bed) => {
                      const isSelected = selectedUnitId === bed.id;
                      return (
                        <div
                          key={bed.id}
                          onClick={() => handleSelectUnit(bed)}
                          style={{
                            cursor: "pointer",
                            padding: "8px 10px",
                            borderRadius: "8px",
                            border: isSelected ? "2px solid #fbbf24" : "1px solid #475569",
                            background: "rgba(15, 23, 42, 0.45)",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700 }}>
                            <span className="mono">{bed.bedCode}</span>
                            <span className="mono">{bed.occupancyStatus}</span>
                          </div>
                          <div style={{ fontSize: "13px", marginTop: "2px" }}>
                            {bed.tenantName ? `Resident: ${bed.tenantName}` : "Vacant Bed"}
                          </div>
                          <div className="mono" style={{ fontSize: "12px", color: "#94a3b8", marginTop: "2px" }}>
                            ₹{Number(bed.monthlyRentInr).toLocaleString("en-IN")} • Rent: {bed.rentStatus}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid">
            <div className="card">
              <div className="card-head">
                {editForm ? `Edit Selected Bed / Room (#${editForm.roomNumber} - ${editForm.bedCode})` : "Select a Bed to Edit"}
              </div>
              {editForm ? (
                <form onSubmit={handleSaveUnitEdit}>
                  <div className="field">
                    <label>Building &amp; Floor</label>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <input
                        className="input"
                        value={editForm.buildingName || ""}
                        onChange={(e) => setEditForm({ ...editForm, buildingName: e.target.value })}
                      />
                      <input
                        className="input"
                        value={editForm.floorName || ""}
                        onChange={(e) => setEditForm({ ...editForm, floorName: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label>Room Number &amp; Bed Code</label>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <input
                        className="input"
                        value={editForm.roomNumber || ""}
                        onChange={(e) => setEditForm({ ...editForm, roomNumber: e.target.value })}
                      />
                      <input
                        className="input"
                        value={editForm.bedCode || ""}
                        onChange={(e) => setEditForm({ ...editForm, bedCode: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label>Resident Name &amp; Email</label>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <input
                        className="input"
                        placeholder="Resident Name"
                        value={editForm.tenantName || ""}
                        onChange={(e) => setEditForm({ ...editForm, tenantName: e.target.value })}
                      />
                      <input
                        className="input"
                        placeholder="Resident Email"
                        value={editForm.tenantEmail || ""}
                        onChange={(e) => setEditForm({ ...editForm, tenantEmail: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label>Monthly Rent (INR ₹)</label>
                    <input
                      type="number"
                      className="input mono"
                      value={editForm.monthlyRentInr ?? 0}
                      onChange={(e) => setEditForm({ ...editForm, monthlyRentInr: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>Occupancy Status &amp; Rent Status</label>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <select
                        className="input"
                        value={editForm.occupancyStatus || "VACANT"}
                        onChange={(e) => setEditForm({ ...editForm, occupancyStatus: e.target.value })}
                      >
                        <option value="VACANT">VACANT</option>
                        <option value="OCCUPIED">OCCUPIED</option>
                        <option value="LEAVE_REQUESTED">LEAVE_REQUESTED</option>
                      </select>
                      <select
                        className="input"
                        value={editForm.rentStatus || "PENDING"}
                        onChange={(e) => setEditForm({ ...editForm, rentStatus: e.target.value })}
                      >
                        <option value="PENDING">PENDING</option>
                        <option value="PAID">PAID</option>
                      </select>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <button className="btn-submit" type="submit">Save Room / Bed Changes</button>
                    {selectedUnit && (
                      <button
                        type="button"
                        className="act act-del"
                        onClick={() => handleDeleteUnit(selectedUnit.id)}
                      >
                        Delete Bed
                      </button>
                    )}
                  </div>
                </form>
              ) : null}

              <hr style={{ margin: "20px 0", opacity: 0.25 }} />
              <div className="card-head">Add New Room / Bed</div>
              <form onSubmit={handleAddUnit}>
                <div className="field">
                  <label>Building &amp; Floor</label>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <input
                      className="input"
                      value={newUnitForm.buildingName}
                      onChange={(e) => setNewUnitForm({ ...newUnitForm, buildingName: e.target.value })}
                      required
                    />
                    <input
                      className="input"
                      value={newUnitForm.floorName}
                      onChange={(e) => setNewUnitForm({ ...newUnitForm, floorName: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="field">
                  <label>Room No, Bed Code &amp; Rent (₹)</label>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <input
                      className="input"
                      placeholder="Room No"
                      value={newUnitForm.roomNumber}
                      onChange={(e) => setNewUnitForm({ ...newUnitForm, roomNumber: e.target.value })}
                      required
                    />
                    <input
                      className="input"
                      placeholder="Bed Code"
                      value={newUnitForm.bedCode}
                      onChange={(e) => setNewUnitForm({ ...newUnitForm, bedCode: e.target.value })}
                      required
                    />
                    <input
                      type="number"
                      className="input mono"
                      value={newUnitForm.monthlyRentInr}
                      onChange={(e) => setNewUnitForm({ ...newUnitForm, monthlyRentInr: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="field">
                  <label>Optional Resident Name &amp; Email</label>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <input
                      className="input"
                      placeholder="Resident Name (optional)"
                      value={newUnitForm.tenantName}
                      onChange={(e) => setNewUnitForm({ ...newUnitForm, tenantName: e.target.value })}
                    />
                    <input
                      className="input"
                      placeholder="Resident Email (optional)"
                      value={newUnitForm.tenantEmail}
                      onChange={(e) => setNewUnitForm({ ...newUnitForm, tenantEmail: e.target.value })}
                    />
                  </div>
                </div>
                <button className="btn-submit" type="submit">Add Room / Bed</button>
              </form>
            </div>

            <div className="card">
              <div className="card-head">All Rooms, Booked Beds &amp; Rent Ledger</div>
              <table>
                <thead>
                  <tr>
                    <th>Room / Bed</th>
                    <th>Resident</th>
                    <th>Rent</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {units.map((u) => (
                    <tr key={u.id}>
                      <td className="mono">
                        <strong>R-{u.roomNumber}</strong> / {u.bedCode}
                        <div style={{ fontSize: "11px", color: "#94a3b8" }}>{u.floorName}</div>
                      </td>
                      <td>
                        {u.tenantName || <span style={{ color: "#94a3b8" }}>Vacant</span>}
                        {u.leaveRequestNote ? (
                          <div style={{ fontSize: "11px", color: "#fbbf24" }}>Leave: {u.leaveRequestNote}</div>
                        ) : null}
                      </td>
                      <td className="mono">
                        ₹{Number(u.monthlyRentInr).toLocaleString("en-IN")}
                        <div style={{ fontSize: "11px" }}>{u.rentStatus}</div>
                      </td>
                      <td className="mono">{u.occupancyStatus}</td>
                      <td>
                        <button type="button" className="act" onClick={() => handleSelectUnit(u)}>
                          Edit
                        </button>
                        <button type="button" className="act act-del" onClick={() => handleDeleteUnit(u.id)}>
                          Del
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <hr style={{ margin: "20px 0", opacity: 0.25 }} />
              <div className="card-head">Resident Messages, Rent Receipts, Leave &amp; Complaints</div>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {messages.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      padding: "10px 12px",
                      borderRadius: "8px",
                      border: "1px solid #334155",
                      background: "rgba(15, 23, 42, 0.35)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }} className="mono">
                      <span>
                        <strong>{m.category}</strong> • {m.senderName} (Room {m.roomNumber})
                      </span>
                      <span>{m.status}</span>
                    </div>
                    <p style={{ margin: "6px 0" }}>{m.content}</p>
                    {m.adminReply && (
                      <p className="mono" style={{ fontSize: "12px", color: "#34d399", margin: "4px 0" }}>
                        Owner Reply: {m.adminReply}
                      </p>
                    )}
                    {m.status !== "RESOLVED" && (
                      <div style={{ display: "flex", gap: "6px", marginTop: "8px" }}>
                        <input
                          className="input"
                          placeholder="Write reply to resident..."
                          value={replyDrafts[m.id] || ""}
                          onChange={(e) => setReplyDrafts({ ...replyDrafts, [m.id]: e.target.value })}
                        />
                        <button type="button" className="act" onClick={() => handleResolveMessage(m.id)}>
                          Reply &amp; Resolve
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="grid">
          <div className="card">
            <div className="card-head">My Room, Bed &amp; Rent Actions</div>
            {myUnit ? (
              <div>
                <p className="mono">Building: {myUnit.buildingName} ({myUnit.floorName})</p>
                <p className="mono">Room &amp; Bed: Room {myUnit.roomNumber} • {myUnit.bedCode}</p>
                <p className="mono">
                  Monthly Rent: ₹{Number(myUnit.monthlyRentInr).toLocaleString("en-IN")} —{" "}
                  <strong>{myUnit.rentStatus}</strong>
                </p>
                <p className="mono">Occupancy Status: <strong>{myUnit.occupancyStatus}</strong></p>

                <div style={{ display: "flex", gap: "10px", marginTop: "14px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="btn-submit"
                    onClick={() => handleCustomerPayRent(myUnit)}
                  >
                    Pay Rent Now (₹{Number(myUnit.monthlyRentInr).toLocaleString("en-IN")})
                  </button>
                </div>

                <form onSubmit={handleCustomerLeave} style={{ marginTop: "18px" }}>
                  <div className="field">
                    <label>Request Room Leave / Vacating Notice</label>
                    <input
                      className="input"
                      placeholder="Reason or vacating date (e.g. Moving out on 30th)"
                      value={customerNote.leaveReason}
                      onChange={(e) => setCustomerNote({ ...customerNote, leaveReason: e.target.value })}
                      required
                    />
                  </div>
                  <button type="submit" className="act act-del">
                    Submit Room Leave Request
                  </button>
                </form>
              </div>
            ) : (
              <p>No room assigned yet.</p>
            )}
          </div>

          <div className="card">
            <div className="card-head">Direct Message, Complaint or Feedback to Owner</div>
            <form onSubmit={handleCustomerMessage}>
              <div className="field">
                <label>Type</label>
                <select
                  className="input"
                  value={customerNote.category}
                  onChange={(e) => setCustomerNote({ ...customerNote, category: e.target.value })}
                >
                  <option value="MESSAGE">Direct Message to Owner</option>
                  <option value="COMPLAINT">Complaint / Maintenance Issue</option>
                  <option value="FEEDBACK">Feedback</option>
                </select>
              </div>
              <div className="field">
                <label>Your Message / Details</label>
                <input
                  className="input"
                  placeholder="Type your message, complaint, or feedback..."
                  value={customerNote.content}
                  onChange={(e) => setCustomerNote({ ...customerNote, content: e.target.value })}
                  required
                />
              </div>
              <button type="submit" className="btn-submit">Send to Owner</button>
            </form>

            <hr style={{ margin: "18px 0", opacity: 0.25 }} />
            <div className="card-head">Recent Activity &amp; Owner Replies</div>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {messages.map((m) => (
                <div
                  key={m.id}
                  style={{
                    padding: "8px 10px",
                    borderRadius: "8px",
                    border: "1px solid #334155",
                  }}
                >
                  <div className="mono" style={{ fontSize: "12px" }}>
                    <strong>{m.category}</strong> • Room {m.roomNumber} • {m.status}
                  </div>
                  <div style={{ marginTop: "4px" }}>{m.content}</div>
                  {m.adminReply && (
                    <div className="mono" style={{ fontSize: "12px", color: "#34d399", marginTop: "4px" }}>
                      Owner Reply: {m.adminReply}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
