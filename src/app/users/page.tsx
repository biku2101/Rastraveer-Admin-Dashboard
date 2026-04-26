"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/DashboardLayout";
import { users as initialUsers, User, Goal } from "@/lib/db";
import { GOAL_COLORS, formatDate } from "@/lib/utils";
import { Search, Filter, ShieldAlert, ShieldCheck, Users, Plus, X } from "lucide-react";

type ConfirmModal = { user: User; newStatus: "Active" | "Blocked" } | null;

export default function UsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState(initialUsers);
  const [search, setSearch] = useState("");
  const [goalFilter, setGoalFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [confirmModal, setConfirmModal] = useState<ConfirmModal>(null);

  const goals = ["All", "Weight Loss", "Muscle Building", "Endurance", "Flexibility", "Mental Wellness"];
  const statuses = ["All", "Active", "Blocked"];

  const emptyUser = () => ({
    name: "",
    phone: "",
    email: "",
    goal: "Weight Loss" as Goal,
    bmi: 22,
  });

  const [addModal, setAddModal] = useState(false);
  const [form, setForm] = useState(emptyUser());
  const [tempPass, setTempPass] = useState("");

  const handleAdd = () => {
    if (!form.name.trim()) return;
    const pass = "US@" + Math.random().toString(36).slice(2, 8).toUpperCase();
    const newUser: User = {
      id: `usr-${Date.now()}`,
      name: form.name,
      phone: form.phone,
      email: form.email,
      goal: form.goal,
      bmi: Number(form.bmi) || 22,
      status: "Active",
      assignedExpertId: null,
      assignedPlanId: null,
      joinDate: new Date().toISOString().split("T")[0],
      avatar: form.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2),
      streak: 0,
      totalPoints: 0,
      medicalCertUploaded: false,
      weeklyProgress: [0, 0, 0, 0, 0, 0, 0],
    };
    setUsers((prev) => [...prev, newUser]);
    setTempPass(pass);
    setForm(emptyUser());
  };

  const filtered = users.filter((u) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q || u.name.toLowerCase().includes(q) || u.phone.includes(q);
    const matchGoal = goalFilter === "All" || u.goal === goalFilter;
    const matchStatus = statusFilter === "All" || u.status === statusFilter;
    return matchSearch && matchGoal && matchStatus;
  });

  const handleToggle = (user: User) => {
    setConfirmModal({
      user,
      newStatus: user.status === "Active" ? "Blocked" : "Active",
    });
  };

  const confirmToggle = () => {
    if (!confirmModal) return;
    setUsers((prev) =>
      prev.map((u) =>
        u.id === confirmModal.user.id
          ? { ...u, status: confirmModal.newStatus }
          : u
      )
    );
    setConfirmModal(null);
  };

  return (
    <DashboardLayout>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "2rem" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
            <Users size={18} color="var(--accent-primary)" />
            <p style={{ fontSize: "0.8rem", color: "var(--accent-primary)", fontWeight: 500 }}>Management</p>
          </div>
          <h1
            style={{
              fontFamily: "var(--font-space), system-ui, sans-serif",
              fontSize: "1.75rem",
              fontWeight: 700,
              color: "var(--text-primary)",
            }}
          >
            User Management
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginTop: "0.25rem" }}>
            {users.length} registered users · {filtered.length} shown
          </p>
        </div>
        <button id="add-user-btn" className="btn-primary" onClick={() => { setTempPass(""); setAddModal(true); }}>
          <Plus size={15} />
          Add User
        </button>
      </div>

      {/* Filters */}
      <div
        className="glow-card"
        style={{
          padding: "1.25rem",
          marginBottom: "1.5rem",
          display: "flex",
          gap: "1rem",
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <div style={{ position: "relative", flex: 1, minWidth: "200px" }}>
          <Search
            size={15}
            color="var(--text-muted)"
            style={{
              position: "absolute",
              left: "0.875rem",
              top: "50%",
              transform: "translateY(-50%)",
            }}
          />
          <input
            id="user-search"
            className="input-field"
            style={{ paddingLeft: "2.5rem" }}
            placeholder="Search by name or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Filter size={14} color="var(--text-muted)" />
          <select
            id="goal-filter"
            className="select-field"
            value={goalFilter}
            onChange={(e) => setGoalFilter(e.target.value)}
          >
            {goals.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
          <select
            id="status-filter"
            className="select-field"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {statuses.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="glow-card" style={{ padding: "0" }}>
        <div style={{ overflowX: "auto" }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Phone</th>
                <th>Goal</th>
                <th>BMI</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", color: "var(--text-muted)", padding: "3rem" }}>
                    No users match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((user) => (
                  <tr
                    key={user.id}
                    className="clickable"
                    onClick={() => router.push(`/users/${user.id}`)}
                  >
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                        <div
                          className="avatar"
                          style={{
                            background: "linear-gradient(135deg, #6366f1, #3b82f6)",
                            color: "white",
                          }}
                        >
                          {user.avatar}
                        </div>
                        <p style={{ fontWeight: 500, color: "var(--text-primary)" }}>{user.name}</p>
                      </div>
                    </td>
                    <td style={{ color: "var(--text-secondary)" }}>{user.phone}</td>
                    <td>
                      <span
                        className={GOAL_COLORS[user.goal]}
                        style={{ padding: "2px 10px", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 500 }}
                      >
                        {user.goal}
                      </span>
                    </td>
                    <td>
                      <span
                        style={{
                          color:
                            user.bmi > 27
                              ? "#f87171"
                              : user.bmi < 18.5
                              ? "#facc15"
                              : "#4ade80",
                          fontWeight: 600,
                        }}
                      >
                        {user.bmi}
                      </span>
                    </td>
                    <td>
                      <span className={user.status === "Active" ? "chip-active" : "chip-blocked"}>
                        {user.status}
                      </span>
                    </td>
                    <td style={{ color: "var(--text-secondary)", fontSize: "0.82rem" }}>
                      {formatDate(user.joinDate)}
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <button
                        id={`toggle-${user.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggle(user);
                        }}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.4rem",
                          padding: "0.3rem 0.8rem",
                          borderRadius: "8px",
                          fontSize: "0.75rem",
                          fontWeight: 600,
                          border: "1px solid",
                          cursor: "pointer",
                          background: "transparent",
                          ...(user.status === "Active"
                            ? {
                                color: "#f87171",
                                borderColor: "rgba(239,68,68,0.3)",
                              }
                            : {
                                color: "#4ade80",
                                borderColor: "rgba(34,197,94,0.3)",
                              }),
                          transition: "all 0.2s",
                        }}
                      >
                        {user.status === "Active" ? (
                          <><ShieldAlert size={12} /> Block</>
                        ) : (
                          <><ShieldCheck size={12} /> Unblock</>
                        )}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirm Modal */}
      {confirmModal && (
        <div className="modal-overlay">
          <div className="modal-box">
            <div
              style={{
                width: "52px",
                height: "52px",
                borderRadius: "14px",
                background:
                  confirmModal.newStatus === "Blocked"
                    ? "rgba(239,68,68,0.15)"
                    : "rgba(34,197,94,0.15)",
                border: `1px solid ${
                  confirmModal.newStatus === "Blocked"
                    ? "rgba(239,68,68,0.3)"
                    : "rgba(34,197,94,0.3)"
                }`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: "1rem",
              }}
            >
              {confirmModal.newStatus === "Blocked" ? (
                <ShieldAlert size={24} color="#f87171" />
              ) : (
                <ShieldCheck size={24} color="#4ade80" />
              )}
            </div>
            <h3
              style={{
                fontFamily: "var(--font-space), system-ui, sans-serif",
                fontSize: "1.2rem",
                fontWeight: 700,
                color: "var(--text-primary)",
                marginBottom: "0.5rem",
              }}
            >
              {confirmModal.newStatus === "Blocked" ? "Block" : "Unblock"} User?
            </h3>
            <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginBottom: "1.5rem" }}>
              Are you sure you want to {confirmModal.newStatus === "Blocked" ? "block" : "unblock"}{" "}
              <strong style={{ color: "var(--text-primary)" }}>{confirmModal.user.name}</strong>? This will
              change their access status.
            </p>
            <div style={{ display: "flex", gap: "0.75rem" }}>
              <button
                className="btn-ghost"
                style={{ flex: 1, justifyContent: "center" }}
                onClick={() => setConfirmModal(null)}
              >
                Cancel
              </button>
              <button
                id="confirm-toggle"
                onClick={confirmToggle}
                style={{
                  flex: 1,
                  padding: "0.6rem",
                  borderRadius: "10px",
                  border: "none",
                  cursor: "pointer",
                  fontWeight: 600,
                  fontSize: "0.875rem",
                  background:
                    confirmModal.newStatus === "Blocked"
                      ? "linear-gradient(135deg, #ef4444, #dc2626)"
                      : "linear-gradient(135deg, #22c55e, #16a34a)",
                  color: "white",
                  boxShadow:
                    confirmModal.newStatus === "Blocked"
                      ? "0 4px 15px rgba(239,68,68,0.3)"
                      : "0 4px 15px rgba(34,197,94,0.3)",
                }}
              >
                Confirm {confirmModal.newStatus === "Blocked" ? "Block" : "Unblock"}
              </button>
            </div>
          </div>
        </div>
      )}
      {addModal && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ maxWidth: "520px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
              <h3 style={{ fontFamily: "var(--font-space), system-ui, sans-serif", fontWeight: 700, color: "var(--text-primary)", fontSize: "1.15rem" }}>
                Add New User
              </h3>
              <button
                onClick={() => setAddModal(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}
              >
                <X size={18} />
              </button>
            </div>

            {!tempPass ? (
              <>
                <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "0.78rem", color: "var(--text-secondary)", marginBottom: "0.4rem" }}>Full Name *</label>
                    <input
                      id="user-name"
                      className="input-field"
                      placeholder="Jane Doe"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.78rem", color: "var(--text-secondary)", marginBottom: "0.4rem" }}>Goal</label>
                    <select
                      id="user-goal"
                      className="select-field"
                      value={form.goal}
                      onChange={(e) => setForm({ ...form, goal: e.target.value as Goal })}
                      style={{ width: "100%" }}
                    >
                      {goals.filter(g => g !== "All").map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.78rem", color: "var(--text-secondary)", marginBottom: "0.4rem" }}>Phone</label>
                    <input
                      id="user-phone"
                      className="input-field"
                      placeholder="+91 98XXX XXXXX"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.78rem", color: "var(--text-secondary)", marginBottom: "0.4rem" }}>Email</label>
                    <input
                      id="user-email"
                      className="input-field"
                      placeholder="user@example.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.78rem", color: "var(--text-secondary)", marginBottom: "0.4rem" }}>BMI</label>
                    <input
                      id="user-bmi"
                      type="number"
                      className="input-field"
                      placeholder="22"
                      value={form.bmi}
                      onChange={(e) => setForm({ ...form, bmi: Number(e.target.value) })}
                    />
                  </div>
                </div>
                <div style={{ display: "flex", gap: "0.75rem", marginTop: "1.5rem" }}>
                  <button className="btn-ghost" style={{ flex: 1, justifyContent: "center" }} onClick={() => setAddModal(false)}>
                    Cancel
                  </button>
                  <button
                    id="save-user"
                    className="btn-primary"
                    style={{ flex: 1, justifyContent: "center" }}
                    onClick={handleAdd}
                  >
                    Add User
                  </button>
                </div>
              </>
            ) : (
              <div style={{ textAlign: "center" }}>
                <div
                  style={{
                    background: "rgba(16,185,129,0.1)",
                    border: "1px solid rgba(16,185,129,0.3)",
                    borderRadius: "14px",
                    padding: "1.5rem",
                    marginBottom: "1.25rem",
                  }}
                >
                  <p style={{ color: "#4ade80", fontWeight: 600, marginBottom: "0.5rem" }}>
                    ✓ User Added Successfully!
                  </p>
                  <p style={{ color: "var(--text-secondary)", fontSize: "0.8rem", marginBottom: "1rem" }}>
                    Share this temporary password with the user:
                  </p>
                  <div
                    style={{
                      background: "var(--bg-base)",
                      border: "1px solid var(--border-subtle)",
                      borderRadius: "10px",
                      padding: "0.75rem",
                      fontFamily: "monospace",
                      fontSize: "1.25rem",
                      fontWeight: 700,
                      color: "var(--accent-primary)",
                      letterSpacing: "0.15em",
                    }}
                  >
                    {tempPass}
                  </div>
                </div>
                <button
                  className="btn-primary"
                  style={{ width: "100%", justifyContent: "center" }}
                  onClick={() => setAddModal(false)}
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
