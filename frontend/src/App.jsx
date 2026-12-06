import React, { useEffect, useMemo, useState } from "react";
import "./index.css";
import {
  getActiveSession,
  setActiveSession,
  logoutAccount,
  ownerLoginApi,
  customerLoginApi,
  fetchResidents,
  addResident,
  removeResident,
  fetchAnnouncements,
  createAnnouncement,
  deleteAnnouncement,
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

const BUILDING_EXTERIOR_URL =
  "https://thearchitectsdiary.com/wp-content/uploads/2022/11/JD-Architects-1.jpg";

const BrandLogo = () => (
  <svg width="44" height="44" viewBox="0 0 48 48" fill="none" aria-label="VaultPulse Building Logo">
    <defs>
      <linearGradient id="vpGrad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#f59e0b" />
        <stop offset="100%" stopColor="#38bdf8" />
      </linearGradient>
    </defs>
    <rect x="3" y="3" width="42" height="42" rx="12" fill="#0f172a" stroke="url(#vpGrad)" strokeWidth="2.5" />
    <path d="M13 33V16L22 12V33H13Z" fill="url(#vpGrad)" opacity="0.92" />
    <path d="M25 33V19L35 15V33H25Z" stroke="#f8fafc" strokeWidth="2" />
    <circle cx="24" cy="38" r="2.2" fill="#34d399" />
  </svg>
);

const INITIAL_SEED_UNITS = [
  {
    buildingName: "VaultPulse Heights",
    floorName: "Floor 1",
    roomNumber: "101",
    bedCode: "Bed-A",
    tenantName: "Rohan Deshmukh",
    tenantEmail: "rohan@resident.in",
    tenantPhone: "9822011001",
    monthlyRentInr: 8500,
    meterUnits: 28,
    utilityShareInr: 252,
    rentStatus: "PAID",
    occupancyStatus: "OCCUPIED",
    leaveRequestNote: "",
  },
  {
    buildingName: "VaultPulse Heights",
    floorName: "Floor 1",
    roomNumber: "101",
    bedCode: "Bed-B",
    tenantName: "",
    tenantEmail: "",
    tenantPhone: "",
    monthlyRentInr: 8500,
    meterUnits: 12,
    utilityShareInr: 108,
    rentStatus: "PENDING",
    occupancyStatus: "VACANT",
    leaveRequestNote: "",
  },
  {
    buildingName: "VaultPulse Heights",
    floorName: "Floor 2",
    roomNumber: "201",
    bedCode: "Bed-A",
    tenantName: "Ananya Kulkarni",
    tenantEmail: "ananya@resident.in",
    tenantPhone: "9822011002",
    monthlyRentInr: 9500,
    meterUnits: 34,
    utilityShareInr: 306,
    rentStatus: "PENDING",
    occupancyStatus: "LEAVE_REQUESTED",
    leaveRequestNote: "Relocating to hometown next month",
  },
];

const INITIAL_SEED_RESIDENTS = [
  {
    fullName: "Rohan Deshmukh",
    email: "rohan@resident.in",
    phone: "9822011001",
    roomNumber: "101",
    bedCode: "Bed-A",
    active: true,
  },
  {
    fullName: "Ananya Kulkarni",
    email: "ananya@resident.in",
    phone: "9822011002",
    roomNumber: "201",
    bedCode: "Bed-A",
    active: true,
  },
];

const App = () => {
  const [user, setUser] = useState(() => getActiveSession());
  const [portalMode, setPortalMode] = useState("CUSTOMER"); // "CUSTOMER" | "OWNER"
  const [customerForm, setCustomerForm] = useState({ email: "" });
  const [ownerForm, setOwnerForm] = useState({
    name: "Building Owner",
    email: "owner@vaultpulse.in",
    password: "",
  });
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [units, setUnits] = useState([]);
  const [residents, setResidents] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [messages, setMessages] = useState([]);
  const [summary, setSummary] = useState({
    totalBeds: 0,
    occupiedBeds: 0,
    vacantBeds: 0,
    leaveRequests: 0,
    collectedRentInr: 0,
    pendingRentInr: 0,
    totalMeterUnits: 0,
    openTickets: 0,
  });

  const [selectedBuilding, setSelectedBuilding] = useState("ALL");
  const [selectedUnitId, setSelectedUnitId] = useState(null);
  const [editForm, setEditForm] = useState(null);

  const [newUnitForm, setNewUnitForm] = useState({
    buildingName: "VaultPulse Heights",
    floorName: "Floor 1",
    roomNumber: "102",
    bedCode: "Bed-A",
    tenantName: "",
    tenantEmail: "",
    tenantPhone: "",
    monthlyRentInr: 8500,
    meterUnits: 20,
    rentStatus: "PENDING",
    occupancyStatus: "VACANT",
  });

  const [newResidentForm, setNewResidentForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    roomNumber: "101",
    bedCode: "Bed-B",
  });

  const [newNoticeForm, setNewNoticeForm] = useState({
    title: "",
    body: "",
    tag: "NOTICE",
  });

  const [visitorForm, setVisitorForm] = useState({
    visitorName: "",
    purpose: "Family / Parcel Visit",
  });

  const [customerNote, setCustomerNote] = useState({
    category: "MESSAGE",
    content: "",
    leaveReason: "",
  });
  const [replyDrafts, setReplyDrafts] = useState({});

  const loadWorkspaceData = async (activeUser = user) => {
    if (!activeUser) return;
    try {
      let [unitList, msgList, sumData, noticeList] = await Promise.all([
        fetchPgUnits(),
        fetchPgMessages(),
        fetchPgSummary(),
        fetchAnnouncements(),
      ]);

      if (!Array.isArray(unitList) || unitList.length === 0) {
        for (const seed of INITIAL_SEED_UNITS) {
          await addPgUnit(seed);
        }
        unitList = await fetchPgUnits();
        sumData = await fetchPgSummary();
      }

      if (activeUser.role === "ADMIN") {
        let resList = await fetchResidents();
        if (!Array.isArray(resList) || resList.length === 0) {
          for (const r of INITIAL_SEED_RESIDENTS) {
            await addResident(r);
          }
          resList = await fetchResidents();
        }
        setResidents(resList);
      }

      setUnits(unitList);
      setMessages(msgList);
      setSummary(sumData);
      setAnnouncements(noticeList);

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
      loadWorkspaceData(user);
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
    return units.find((u) => String(u.roomNumber) === String(user.roomNumber)) || null;
  }, [units, user]);

  const handleSelectUnit = (unit) => {
    setSelectedUnitId(unit.id);
    setEditForm({ ...unit });
  };

  const handleCustomerLogin = async (e) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await customerLoginApi({ email: customerForm.email });
      setActiveSession(res);
      setUser(res);
    } catch (err) {
      const msg = err?.response?.data?.message || "Access denied: Resident not added by Owner.";
      setAuthError(msg);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleOwnerLogin = async (e) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await ownerLoginApi(ownerForm);
      setActiveSession(res);
      setUser(res);
      setOwnerForm({ ...ownerForm, password: "" });
    } catch (err) {
      const msg = err?.response?.data?.message || "Invalid Owner Password.";
      setAuthError(msg);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveUnitEdit = async (e) => {
    e.preventDefault();
    if (!editForm || !editForm.id) return;
    const unitsVal = Number(editForm.meterUnits || 0);
    const utilVal = Math.round(unitsVal * 9 * 100) / 100;
    await updatePgUnit(editForm.id, {
      ...editForm,
      monthlyRentInr: Number(editForm.monthlyRentInr),
      meterUnits: unitsVal,
      utilityShareInr: utilVal,
    });
    await loadWorkspaceData(user);
  };

  const handleAddUnit = async (e) => {
    e.preventDefault();
    if (!newUnitForm.roomNumber.trim() || !newUnitForm.bedCode.trim()) return;
    const unitsVal = Number(newUnitForm.meterUnits || 0);
    await addPgUnit({
      ...newUnitForm,
      monthlyRentInr: Number(newUnitForm.monthlyRentInr),
      meterUnits: unitsVal,
      utilityShareInr: Math.round(unitsVal * 9 * 100) / 100,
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
    await loadWorkspaceData(user);
  };

  const handleDeleteUnit = async (id) => {
    await deletePgUnit(id);
    await loadWorkspaceData(user);
  };

  const handleAddResident = async (e) => {
    e.preventDefault();
    if (!newResidentForm.email.trim()) return;
    await addResident({ ...newResidentForm, active: true });
    setNewResidentForm({
      fullName: "",
      email: "",
      phone: "",
      roomNumber: "101",
      bedCode: "Bed-B",
    });
    await loadWorkspaceData(user);
  };

  const handleRemoveResident = async (id) => {
    await removeResident(id);
    await loadWorkspaceData(user);
  };

  const handleCreateNotice = async (e) => {
    e.preventDefault();
    if (!newNoticeForm.title.trim() || !newNoticeForm.body.trim()) return;
    await createAnnouncement(newNoticeForm);
    setNewNoticeForm({ title: "", body: "", tag: "NOTICE" });
    await loadWorkspaceData(user);
  };

  const handleCustomerPayRent = async (unit) => {
    await payUnitRent(unit.id, {
      payerName: user.name,
      payerEmail: user.email,
    });
    await loadWorkspaceData(user);
  };

  const handleCustomerLeave = async (e) => {
    e.preventDefault();
    if (!myUnit) return;
    await requestUnitLeave(myUnit.id, {
      reason: customerNote.leaveReason || "Customer requested room leave via app",
    });
    setCustomerNote({ ...customerNote, leaveReason: "" });
    await loadWorkspaceData(user);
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
    await loadWorkspaceData(user);
  };

  const handleVisitorPass = async (e) => {
    e.preventDefault();
    if (!visitorForm.visitorName.trim()) return;
    await sendPgMessage({
      senderRole: "CUSTOMER",
      senderName: user.name,
      senderEmail: user.email,
      roomNumber: myUnit ? `${myUnit.roomNumber} (${myUnit.bedCode})` : user.roomNumber || "General",
      category: "VISITOR_PASS",
      content: `Visitor Pass Request: ${visitorForm.visitorName.trim()} (${visitorForm.purpose})`,
      status: "OPEN",
    });
    setVisitorForm({ visitorName: "", purpose: "Family / Parcel Visit" });
    await loadWorkspaceData(user);
  };

  const handleResolveMessage = async (id) => {
    const replyText = replyDrafts[id] || "Acknowledged & resolved by Building Owner.";
    await resolvePgMessage(id, replyText);
    await loadWorkspaceData(user);
  };

  const handleDownloadStatement = () => {
    const lines = [
      `VaultPulse PG & Building Statement - ${user.name} (${user.role})`,
      `Generated: ${new Date().toISOString()}`,
      `Total Beds: ${summary.totalBeds} | Occupied: ${summary.occupiedBeds} | Vacant: ${summary.vacantBeds}`,
      `Collected Rent: INR ${summary.collectedRentInr} | Pending Rent: INR ${summary.pendingRentInr}`,
      `--- UNITS ---`,
      ...units.map(
        (u) =>
          `Room ${u.roomNumber} (${u.bedCode}) | Tenant: ${u.tenantName || "Vacant"} | Rent: INR ${u.monthlyRentInr} (${u.rentStatus}) | Status: ${u.occupancyStatus}`
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vaultpulse-pg-statement.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!user) {
    return (
      <div className="shell">
        <header className="header">
          <div className="logo-box">
            <BrandLogo />
            <div>
              <h1>VaultPulse PG &amp; Building Command</h1>
              <p>Strict Owner Passkey Vault + Admin-Approved Resident Access</p>
            </div>
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <button
              type="button"
              className="act"
              onClick={() => {
                setPortalMode("CUSTOMER");
                setAuthError("");
              }}
            >
              Customer Login
            </button>
            <button
              type="button"
              className="act"
              onClick={() => {
                setPortalMode("OWNER");
                setAuthError("");
              }}
            >
              Owner Login (Protected)
            </button>
          </div>
        </header>

        <div className="grid">
          <div className="card">
            <img
              src={BUILDING_EXTERIOR_URL}
              alt="VaultPulse PG Building Exterior"
              className="hero-bldg-img"
            />
            <div className="card-head">Access Rules</div>
            <p style={{ color: "#94a3b8", fontSize: "13px", lineHeight: 1.55 }}>
              • <strong>Owner Login:</strong> Separate protected owner entry requiring the valid owner password. Nobody else can claim admin access.
            </p>
            <p style={{ color: "#94a3b8", fontSize: "13px", lineHeight: 1.55 }}>
              • <strong>Customer Login:</strong> Only residents whose email is explicitly added by the Owner can log in to pay rent, request room leave, get visitor passes, chat, and view notices.
            </p>
          </div>

          {portalMode === "OWNER" ? (
            <div className="card">
              <span className="pill-badge">DEDICATED OWNER VAULT</span>
              <div className="card-head" style={{ marginTop: "10px" }}>
                Owner / Building Admin Sign In
              </div>
              {authError && (
                <p style={{ color: "#f87171", fontWeight: 700, fontSize: "13px" }}>{authError}</p>
              )}
              <form onSubmit={handleOwnerLogin}>
                <div className="field">
                  <label>Owner Name</label>
                  <input
                    className="input"
                    value={ownerForm.name}
                    onChange={(e) => setOwnerForm({ ...ownerForm, name: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Owner Email</label>
                  <input
                    type="email"
                    className="input"
                    value={ownerForm.email}
                    onChange={(e) => setOwnerForm({ ...ownerForm, email: e.target.value })}
                    required
                  />
                </div>
                <div className="field">
                  <label>Owner Security Password</label>
                  <input
                    type="password"
                    className="input mono"
                    placeholder="Enter owner password"
                    value={ownerForm.password}
                    onChange={(e) => setOwnerForm({ ...ownerForm, password: e.target.value })}
                    required
                  />
                </div>
                <button className="btn-submit" type="submit" disabled={authLoading}>
                  {authLoading ? "Verifying..." : "Unlock Owner Dashboard"}
                </button>
              </form>
            </div>
          ) : (
            <div className="card">
              <span className="pill-badge">RESIDENT PORTAL</span>
              <div className="card-head" style={{ marginTop: "10px" }}>
                Approved Customer Sign In
              </div>
              <p style={{ color: "#94a3b8", fontSize: "12px" }}>
                Default seeded resident: <span className="mono">rohan@resident.in</span> or{" "}
                <span className="mono">ananya@resident.in</span>
              </p>
              {authError && (
                <p style={{ color: "#f87171", fontWeight: 700, fontSize: "13px" }}>{authError}</p>
              )}
              <form onSubmit={handleCustomerLogin}>
                <div className="field">
                  <label>Owner-Added Resident Email</label>
                  <input
                    type="email"
                    className="input"
                    placeholder="resident@example.com"
                    value={customerForm.email}
                    onChange={(e) => setCustomerForm({ email: e.target.value })}
                    required
                  />
                </div>
                <button className="btn-submit" type="submit" disabled={authLoading}>
                  {authLoading ? "Checking Access..." : "Login as Resident"}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="shell">
      <header className="header">
        <div className="logo-box">
          <BrandLogo />
          <div>
            <h1>VaultPulse PG &amp; Building Command</h1>
            <p>
              {user.name} • <span className="mono">{user.role}</span> • {user.email}
            </p>
          </div>
        </div>
        <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
          <span className="live-pill">
            ● {user.role === "ADMIN" ? "Owner Vault Unlocked" : `Room ${myUnit ? myUnit.roomNumber : user.roomNumber} (${myUnit ? myUnit.bedCode : user.bedCode})`}
          </span>
          <button type="button" className="act" onClick={handleDownloadStatement}>
            Export Report
          </button>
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
          <div className="kpi-title">Collected Rent</div>
          <div className="kpi-num" style={{ color: "#34d399" }}>
            ₹{Number(summary.collectedRentInr || 0).toLocaleString("en-IN")}
          </div>
        </div>
        <div className="kpi">
          <div className="kpi-title">Pending Rent / Meter</div>
          <div className="kpi-num" style={{ color: "#f87171" }}>
            ₹{Number(summary.pendingRentInr || 0).toLocaleString("en-IN")} ({summary.totalMeterUnits || 0}u)
          </div>
        </div>
      </section>

      {user.role === "ADMIN" ? (
        <>
          <div className="card" style={{ marginBottom: "18px" }}>
            <div className="grid">
              <div>
                <img
                  src={BUILDING_EXTERIOR_URL}
                  alt="Building Elevation View"
                  className="hero-bldg-img"
                />
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                  <div className="card-head" style={{ margin: 0 }}>
                    Building &amp; Room Visual Map (Click Any Bed to Inspect/Edit)
                  </div>
                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                    {buildings.map((b) => (
                      <button key={b} type="button" className="act" onClick={() => setSelectedBuilding(b)}>
                        {b === "ALL" ? "All Buildings" : b}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <div className="card-head">Manage Allowed Customers (Only Added Emails Can Login)</div>
                <form onSubmit={handleAddResident}>
                  <div className="field">
                    <div style={{ display: "flex", gap: "8px" }}>
                      <input
                        className="input"
                        placeholder="Resident Name"
                        value={newResidentForm.fullName}
                        onChange={(e) => setNewResidentForm({ ...newResidentForm, fullName: e.target.value })}
                        required
                      />
                      <input
                        type="email"
                        className="input"
                        placeholder="resident@email.com"
                        value={newResidentForm.email}
                        onChange={(e) => setNewResidentForm({ ...newResidentForm, email: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="field">
                    <div style={{ display: "flex", gap: "8px" }}>
                      <input
                        className="input"
                        placeholder="Room No"
                        value={newResidentForm.roomNumber}
                        onChange={(e) => setNewResidentForm({ ...newResidentForm, roomNumber: e.target.value })}
                      />
                      <input
                        className="input"
                        placeholder="Bed Code"
                        value={newResidentForm.bedCode}
                        onChange={(e) => setNewResidentForm({ ...newResidentForm, bedCode: e.target.value })}
                      />
                      <input
                        className="input"
                        placeholder="Phone"
                        value={newResidentForm.phone}
                        onChange={(e) => setNewResidentForm({ ...newResidentForm, phone: e.target.value })}
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn-submit">Approve &amp; Add Customer</button>
                </form>

                <div style={{ marginTop: "12px", maxHeight: "150px", overflowY: "auto" }}>
                  {residents.map((r) => (
                    <div
                      key={r.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "6px 8px",
                        borderBottom: "1px solid rgba(148,163,184,0.14)",
                        fontSize: "12px",
                      }}
                    >
                      <span className="mono">
                        <strong>{r.fullName}</strong> ({r.email}) • R-{r.roomNumber}/{r.bedCode}
                      </span>
                      <button type="button" className="act act-del" onClick={() => handleRemoveResident(r.id)}>
                        Revoke
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "12px", marginTop: "16px" }}>
              {roomGroups.map((room) => (
                <div key={room.key} className="card" style={{ padding: "12px" }}>
                  <div className="mono" style={{ fontSize: "11px", color: "#fbbf24" }}>
                    {room.buildingName} • {room.floorName}
                  </div>
                  <div style={{ fontWeight: 700, margin: "4px 0 8px" }}>
                    Room {room.roomNumber} ({room.beds.length} Beds)
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    {room.beds.map((bed) => {
                      const active = selectedUnitId === bed.id;
                      return (
                        <div
                          key={bed.id}
                          onClick={() => handleSelectUnit(bed)}
                          style={{
                            cursor: "pointer",
                            padding: "8px",
                            borderRadius: "8px",
                            border: active ? "2px solid #f59e0b" : "1px solid rgba(148,163,184,0.2)",
                            background: "rgba(2, 6, 23, 0.55)",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }} className="mono">
                            <strong>{bed.bedCode}</strong>
                            <span>{bed.occupancyStatus}</span>
                          </div>
                          <div style={{ fontSize: "12px", marginTop: "3px" }}>
                            {bed.tenantName || "Vacant Bed"}
                          </div>
                          <div className="mono" style={{ fontSize: "11px", color: "#94a3b8", marginTop: "2px" }}>
                            ₹{Number(bed.monthlyRentInr).toLocaleString("en-IN")} + ₹{Number(bed.utilityShareInr || 0)} util • {bed.rentStatus}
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
                {editForm ? `Edit Selected Room / Bed (#${editForm.roomNumber} - ${editForm.bedCode})` : "Select a Bed"}
              </div>
              {editForm && (
                <form onSubmit={handleSaveUnitEdit}>
                  <div className="field">
                    <label>Building &amp; Floor</label>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <input className="input" value={editForm.buildingName || ""} onChange={(e) => setEditForm({ ...editForm, buildingName: e.target.value })} />
                      <input className="input" value={editForm.floorName || ""} onChange={(e) => setEditForm({ ...editForm, floorName: e.target.value })} />
                    </div>
                  </div>
                  <div className="field">
                    <label>Room No &amp; Bed Code</label>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <input className="input" value={editForm.roomNumber || ""} onChange={(e) => setEditForm({ ...editForm, roomNumber: e.target.value })} />
                      <input className="input" value={editForm.bedCode || ""} onChange={(e) => setEditForm({ ...editForm, bedCode: e.target.value })} />
                    </div>
                  </div>
                  <div className="field">
                    <label>Resident Name &amp; Email</label>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <input className="input" placeholder="Resident Name" value={editForm.tenantName || ""} onChange={(e) => setEditForm({ ...editForm, tenantName: e.target.value })} />
                      <input className="input" placeholder="Resident Email" value={editForm.tenantEmail || ""} onChange={(e) => setEditForm({ ...editForm, tenantEmail: e.target.value })} />
                    </div>
                  </div>
                  <div className="field">
                    <label>Monthly Rent (₹) &amp; Meter Units (₹9/unit)</label>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <input type="number" className="input mono" value={editForm.monthlyRentInr ?? 0} onChange={(e) => setEditForm({ ...editForm, monthlyRentInr: e.target.value })} />
                      <input type="number" className="input mono" value={editForm.meterUnits ?? 0} onChange={(e) => setEditForm({ ...editForm, meterUnits: e.target.value })} />
                    </div>
                  </div>
                  <div className="field">
                    <label>Occupancy &amp; Rent Status</label>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <select className="input" value={editForm.occupancyStatus || "VACANT"} onChange={(e) => setEditForm({ ...editForm, occupancyStatus: e.target.value })}>
                        <option value="VACANT">VACANT</option>
                        <option value="OCCUPIED">OCCUPIED</option>
                        <option value="LEAVE_REQUESTED">LEAVE_REQUESTED</option>
                      </select>
                      <select className="input" value={editForm.rentStatus || "PENDING"} onChange={(e) => setEditForm({ ...editForm, rentStatus: e.target.value })}>
                        <option value="PENDING">PENDING</option>
                        <option value="PAID">PAID</option>
                      </select>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button className="btn-submit" type="submit">Save Room / Bed</button>
                    {selectedUnit && (
                      <button type="button" className="act act-del" onClick={() => handleDeleteUnit(selectedUnit.id)}>
                        Delete
                      </button>
                    )}
                  </div>
                </form>
              )}

              <hr style={{ margin: "18px 0", opacity: 0.2 }} />
              <div className="card-head">Add New Room / Bed</div>
              <form onSubmit={handleAddUnit}>
                <div className="field">
                  <div style={{ display: "flex", gap: "8px" }}>
                    <input className="input" placeholder="Room No" value={newUnitForm.roomNumber} onChange={(e) => setNewUnitForm({ ...newUnitForm, roomNumber: e.target.value })} required />
                    <input className="input" placeholder="Bed Code" value={newUnitForm.bedCode} onChange={(e) => setNewUnitForm({ ...newUnitForm, bedCode: e.target.value })} required />
                    <input type="number" className="input mono" placeholder="Rent ₹" value={newUnitForm.monthlyRentInr} onChange={(e) => setNewUnitForm({ ...newUnitForm, monthlyRentInr: e.target.value })} required />
                  </div>
                </div>
                <div className="field">
                  <div style={{ display: "flex", gap: "8px" }}>
                    <input className="input" placeholder="Resident Name" value={newUnitForm.tenantName} onChange={(e) => setNewUnitForm({ ...newUnitForm, tenantName: e.target.value })} />
                    <input className="input" placeholder="Resident Email" value={newUnitForm.tenantEmail} onChange={(e) => setNewUnitForm({ ...newUnitForm, tenantEmail: e.target.value })} />
                  </div>
                </div>
                <button className="btn-submit" type="submit">Add Bed to Building</button>
              </form>

              <hr style={{ margin: "18px 0", opacity: 0.2 }} />
              <div className="card-head">Post Building Notice / Announcement</div>
              <form onSubmit={handleCreateNotice}>
                <div className="field">
                  <input className="input" placeholder="Notice Title (e.g. Water Tank Cleaning)" value={newNoticeForm.title} onChange={(e) => setNewNoticeForm({ ...newNoticeForm, title: e.target.value })} required />
                </div>
                <div className="field">
                  <input className="input" placeholder="Notice message for residents..." value={newNoticeForm.body} onChange={(e) => setNewNoticeForm({ ...newNoticeForm, body: e.target.value })} required />
                </div>
                <button className="act" type="submit">Publish Notice</button>
              </form>
            </div>

            <div className="card">
              <div className="card-head">All Rooms, Booked Beds &amp; Rent Ledger</div>
              <table>
                <thead>
                  <tr>
                    <th>Room / Bed</th>
                    <th>Resident</th>
                    <th>Rent + Meter</th>
                    <th>Status</th>
                    <th>Ops</th>
                  </tr>
                </thead>
                <tbody>
                  {units.map((u) => (
                    <tr key={u.id}>
                      <td className="mono">
                        <strong>R-{u.roomNumber}</strong> / {u.bedCode}
                      </td>
                      <td>
                        {u.tenantName || <span style={{ color: "#94a3b8" }}>Vacant</span>}
                        {u.leaveRequestNote && (
                          <div style={{ fontSize: "11px", color: "#fbbf24" }}>Leave: {u.leaveRequestNote}</div>
                        )}
                      </td>
                      <td className="mono">
                        ₹{Number(u.monthlyRentInr).toLocaleString("en-IN")} (+₹{Number(u.utilityShareInr || 0)})
                        <div style={{ fontSize: "11px" }}>{u.rentStatus}</div>
                      </td>
                      <td className="mono">{u.occupancyStatus}</td>
                      <td>
                        <button type="button" className="act" onClick={() => handleSelectUnit(u)}>Edit</button>
                        <button type="button" className="act act-del" onClick={() => handleDeleteUnit(u.id)}>Del</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <hr style={{ margin: "18px 0", opacity: 0.2 }} />
              <div className="card-head">Resident Inbox: Messages, Payments, Leave, Complaints &amp; Visitors</div>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px", maxHeight: "340px", overflowY: "auto" }}>
                {messages.map((m) => (
                  <div key={m.id} style={{ padding: "10px", borderRadius: "10px", border: "1px solid rgba(148,163,184,0.18)" }}>
                    <div className="mono" style={{ display: "flex", justifyContent: "space-between", fontSize: "11px" }}>
                      <span><strong>{m.category}</strong> • {m.senderName} (Room {m.roomNumber})</span>
                      <span>{m.status}</span>
                    </div>
                    <p style={{ margin: "6px 0", fontSize: "13px" }}>{m.content}</p>
                    {m.adminReply && (
                      <p className="mono" style={{ fontSize: "12px", color: "#34d399", margin: "4px 0" }}>
                        Reply: {m.adminReply}
                      </p>
                    )}
                    {m.status !== "RESOLVED" && (
                      <div style={{ display: "flex", gap: "6px", marginTop: "6px" }}>
                        <input
                          className="input"
                          placeholder="Reply to resident..."
                          value={replyDrafts[m.id] || ""}
                          onChange={(e) => setReplyDrafts({ ...replyDrafts, [m.id]: e.target.value })}
                        />
                        <button type="button" className="act" onClick={() => handleResolveMessage(m.id)}>
                          Resolve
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
            <img src={BUILDING_EXTERIOR_URL} alt="PG Building View" className="hero-bldg-img" />
            <div className="card-head">My Room, Bed &amp; Rent Actions</div>
            {myUnit ? (
              <div>
                <p className="mono">Building: {myUnit.buildingName} ({myUnit.floorName})</p>
                <p className="mono">Room &amp; Bed: Room {myUnit.roomNumber} • {myUnit.bedCode}</p>
                <p className="mono">
                  Monthly Rent: ₹{Number(myUnit.monthlyRentInr).toLocaleString("en-IN")} + Meter Share: ₹{Number(myUnit.utilityShareInr || 0)} ({Number(myUnit.meterUnits || 0)} units)
                </p>
                <p className="mono">
                  Rent Status: <strong>{myUnit.rentStatus}</strong> | Occupancy: <strong>{myUnit.occupancyStatus}</strong>
                </p>

                <button
                  type="button"
                  className="btn-submit"
                  onClick={() => handleCustomerPayRent(myUnit)}
                >
                  Pay Rent + Meter (₹{Number((myUnit.monthlyRentInr || 0) + (myUnit.utilityShareInr || 0)).toLocaleString("en-IN")})
                </button>

                <form onSubmit={handleCustomerLeave} style={{ marginTop: "16px" }}>
                  <div className="field">
                    <label>Request Room Leave / Vacating Notice</label>
                    <input
                      className="input"
                      placeholder="Reason or vacating date..."
                      value={customerNote.leaveReason}
                      onChange={(e) => setCustomerNote({ ...customerNote, leaveReason: e.target.value })}
                      required
                    />
                  </div>
                  <button type="submit" className="act act-del">Submit Room Leave Request</button>
                </form>

                <form onSubmit={handleVisitorPass} style={{ marginTop: "16px" }}>
                  <div className="field">
                    <label>Request Visitor Gate Pass</label>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <input
                        className="input"
                        placeholder="Visitor Name"
                        value={visitorForm.visitorName}
                        onChange={(e) => setVisitorForm({ ...visitorForm, visitorName: e.target.value })}
                        required
                      />
                      <input
                        className="input"
                        placeholder="Purpose"
                        value={visitorForm.purpose}
                        onChange={(e) => setVisitorForm({ ...visitorForm, purpose: e.target.value })}
                      />
                    </div>
                  </div>
                  <button type="submit" className="act">Raise Visitor Pass</button>
                </form>
              </div>
            ) : (
              <p style={{ color: "#94a3b8" }}>Resident profile approved. Ask Owner to link your bed in a room.</p>
            )}
          </div>

          <div className="card">
            <div className="card-head">Direct Message, Complaint or Feedback to Owner</div>
            <form onSubmit={handleCustomerMessage}>
              <div className="field">
                <label>Category</label>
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
                <label>Message Details</label>
                <input
                  className="input"
                  placeholder="Type message, complaint, or feedback..."
                  value={customerNote.content}
                  onChange={(e) => setCustomerNote({ ...customerNote, content: e.target.value })}
                  required
                />
              </div>
              <button type="submit" className="btn-submit">Send to Owner</button>
            </form>

            <hr style={{ margin: "18px 0", opacity: 0.2 }} />
            <div className="card-head">Owner Notice Board</div>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "14px" }}>
              {announcements.length === 0 ? (
                <p className="mono" style={{ fontSize: "12px", color: "#94a3b8" }}>No active notices.</p>
              ) : (
                announcements.map((a) => (
                  <div key={a.id} style={{ padding: "8px 10px", borderRadius: "8px", border: "1px solid rgba(56,189,248,0.28)" }}>
                    <div className="mono" style={{ fontSize: "11px", color: "#7dd3fc" }}>
                      {a.tag} • {a.createdAt}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: "13px" }}>{a.title}</div>
                    <div style={{ fontSize: "12px", color: "#cbd5e1" }}>{a.body}</div>
                  </div>
                ))
              )}
            </div>

            <div className="card-head">My Tickets &amp; Owner Replies</div>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "220px", overflowY: "auto" }}>
              {messages.map((m) => (
                <div key={m.id} style={{ padding: "8px 10px", borderRadius: "8px", border: "1px solid rgba(148,163,184,0.18)" }}>
                  <div className="mono" style={{ fontSize: "11px" }}>
                    <strong>{m.category}</strong> • {m.status}
                  </div>
                  <div style={{ fontSize: "13px", marginTop: "3px" }}>{m.content}</div>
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
