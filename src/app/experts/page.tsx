"use client";

import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { experts as initial, users, Expert, Specialization } from "@/lib/db";
import { GOAL_COLORS, SPEC_COLORS } from "@/lib/utils";
import {
  UserCheck,
  Plus,
  Star,
  Phone,
  Users,
  X,
  BadgeCheck,
  Eye,
} from "lucide-react";

const SPEC_EMOJIS: Record<Specialization, string> = {
  Physiotherapist: "🦴",
  Nutritionist: "🥗",
  Trainer: "💪",
  Yoga: "🧘",
};

type AddModal = boolean;
type SlideOver = Expert | null;

const emptyExpert = () => ({
  name: "",
  specialization: "Trainer" as Specialization,
  phone: "",
  email: "",
});

const SPECS: Specialization[] = ["Physiotherapist", "Nutritionist", "Trainer", "Yoga"];

export default function ExpertsPage() {
  const [experts, setExperts] = useState<Expert[]>(initial);
  const [addModal, setAddModal] = useState<AddModal>(false);
  const [slideOver, setSlideOver] = useState<SlideOver>(null);
  const [form, setForm] = useState(emptyExpert());
  const [tempPass, setTempPass] = useState("");

  const handleAdd = () => {
    if (!form.name.trim()) return;
    const pass = "RV@" + Math.random().toString(36).slice(2, 8).toUpperCase();
    const newExpert: Expert = {
      id: `exp-${Date.now()}`,
      name: form.name,
      specialization: form.specialization,
      phone: form.phone,
      email: form.email,
      isVerified: false,
      assignedUserIds: [],
      avatar: form.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2),
      rating: 4.5,
    };
    setExperts((prev) => [...prev, newExpert]);
    setTempPass(pass);
    setForm(emptyExpert());
  };

  const assignedUsersForExpert = (expert: Expert) =>
    users.filter((u) => expert.assignedUserIds.includes(u.id));

  return (
    <DashboardLayout>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "2rem" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
          <UserCheck size={18} color="var(--accent-primary)" />
          <p style={{ fontSize: "0.8rem", color: "var(--accent-primary)", fontWeight: 500 }}>Management</p>
          </div>
          <h1 style={{ fontFamily: "var(--font-space), system-ui, sans-serif", fontSize: "1.75rem", fontWeight: 700, color: "var(--text-primary)" }}>
            Expert Management
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginTop: "0.25rem" }}>
            {experts.length} professionals · {experts.filter((e) => e.isVerified).length} verified
          </p>
        </div>
        <button id="add-expert-btn" className="btn-primary" onClick={() => { setTempPass(""); setAddModal(true); }}>
          <Plus size={15} />
          Add Expert
        </button>
      </div>

      {/* Stats Strip */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: "1rem",
          marginBottom: "1.5rem",
        }}
      >
        {SPECS.map((spec) => {
          const count = experts.filter((e) => e.specialization === spec).length;
          return (
            <div
              key={spec}
              className="glow-card"
              style={{ padding: "1rem", display: "flex", alignItems: "center", gap: "0.75rem" }}
            >
              <span style={{ fontSize: "1.5rem" }}>{SPEC_EMOJIS[spec]}</span>
              <div>
                <p style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{spec}</p>
                <p style={{ fontWeight: 700, color: "var(--text-primary)", fontSize: "1.1rem", fontFamily: "var(--font-space), system-ui, sans-serif" }}>{count}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Expert Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1rem" }}>
        {experts.map((expert) => {
          const assignedCount = expert.assignedUserIds.length;
          return (
            <div key={expert.id} className="glow-card" style={{ padding: "1.5rem" }}>
              {/* Header */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1rem" }}>
                <div style={{ display: "flex", gap: "0.875rem", alignItems: "center" }}>
                  <div
                    className="avatar"
                    style={{
                      width: "52px",
                      height: "52px",
                      fontSize: "1rem",
                      background: "linear-gradient(135deg, #6366f1, #a855f7)",
                      color: "white",
                    }}
                  >
                    {expert.avatar}
                  </div>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                      <p style={{ fontWeight: 600, color: "var(--text-primary)", fontSize: "0.95rem" }}>{expert.name}</p>
                      {expert.isVerified && (
                        <BadgeCheck size={15} color="#818cf8" />
                      )}
                    </div>
                    <span
                      className={SPEC_COLORS[expert.specialization]}
                      style={{ padding: "1px 8px", borderRadius: "999px", fontSize: "0.7rem", fontWeight: 500 }}
                    >
                      {SPEC_EMOJIS[expert.specialization]} {expert.specialization}
                    </span>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                  <Star size={13} color="#facc15" fill="#facc15" />
                  <span style={{ fontSize: "0.8rem", color: "var(--text-primary)", fontWeight: 600 }}>{expert.rating}</span>
                </div>
              </div>

              {/* Details */}
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginBottom: "1rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <Phone size={12} color="var(--text-muted)" />
                  <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>{expert.phone}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <Users size={12} color="var(--text-muted)" />
                  <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                    {assignedCount} user{assignedCount !== 1 ? "s" : ""} assigned
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button
                  id={`view-users-${expert.id}`}
                  className="btn-ghost"
                  style={{ flex: 1, justifyContent: "center", fontSize: "0.78rem" }}
                  onClick={() => setSlideOver(expert)}
                >
                  <Eye size={12} /> View Users
                </button>
                <button
                  id={`assign-user-${expert.id}`}
                  className="btn-ghost"
                  style={{ flex: 1, justifyContent: "center", fontSize: "0.78rem" }}
                  onClick={() => alert('Assign User flow to be implemented')}
                >
                  <Plus size={12} /> Assign User
                </button>
                {expert.isVerified ? (
                  <div
                    style={{
                      padding: "0.3rem 0.8rem",
                      background: "rgba(99,102,241,0.1)",
                      border: "1px solid rgba(99,102,241,0.2)",
                      borderRadius: "8px",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.3rem",
                    }}
                  >
                    <BadgeCheck size={12} color="#818cf8" />
                    <span style={{ fontSize: "0.72rem", color: "#818cf8", fontWeight: 600 }}>Verified</span>
                  </div>
                ) : (
                  <button
                    id={`verify-${expert.id}`}
                    onClick={() =>
                      setExperts((prev) =>
                        prev.map((e) =>
                          e.id === expert.id ? { ...e, isVerified: true } : e
                        )
                      )
                    }
                    style={{
                      padding: "0.3rem 0.8rem",
                      background: "transparent",
                      border: "1px solid rgba(250,204,21,0.3)",
                      borderRadius: "8px",
                      color: "#facc15",
                      cursor: "pointer",
                      fontSize: "0.72rem",
                      fontWeight: 600,
                      display: "flex",
                      alignItems: "center",
                      gap: "0.3rem",
                      transition: "all 0.2s",
                    }}
                  >
                    ✓ Verify
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Expert Modal */}
      {addModal && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ maxWidth: "520px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
              <h3 style={{ fontFamily: "var(--font-space), system-ui, sans-serif", fontWeight: 700, color: "var(--text-primary)", fontSize: "1.15rem" }}>
                Add New Expert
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
                    <label style={{ display: "block", fontSize: "0.78rem", color: "#8b9cc4", marginBottom: "0.4rem" }}>Full Name *</label>
                    <input
                      id="expert-name"
                      className="input-field"
                      placeholder="Dr. Priya Sharma"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.78rem", color: "#8b9cc4", marginBottom: "0.4rem" }}>Specialization</label>
                    <select
                      id="expert-spec"
                      className="select-field"
                      value={form.specialization}
                      onChange={(e) => setForm({ ...form, specialization: e.target.value as Specialization })}
                      style={{ width: "100%" }}
                    >
                      {SPECS.map((s) => <option key={s} value={s}>{SPEC_EMOJIS[s]} {s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.78rem", color: "#8b9cc4", marginBottom: "0.4rem" }}>Phone</label>
                    <input
                      id="expert-phone"
                      className="input-field"
                      placeholder="+91 98XXX XXXXX"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.78rem", color: "#8b9cc4", marginBottom: "0.4rem" }}>Email</label>
                    <input
                      id="expert-email"
                      className="input-field"
                      placeholder="expert@rashtraveer.in"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                  </div>
                </div>
                <div style={{ display: "flex", gap: "0.75rem", marginTop: "1.5rem" }}>
                  <button className="btn-ghost" style={{ flex: 1, justifyContent: "center" }} onClick={() => setAddModal(false)}>
                    Cancel
                  </button>
                  <button
                    id="save-expert"
                    className="btn-primary"
                    style={{ flex: 1, justifyContent: "center" }}
                    onClick={handleAdd}
                  >
                    Add Expert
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
                    ✓ Expert Added Successfully!
                  </p>
                  <p style={{ color: "#8b9cc4", fontSize: "0.8rem", marginBottom: "1rem" }}>
                    Share this temporary password with the expert:
                  </p>
                  <div
                    style={{
                      background: "#080b14",
                      border: "1px solid #253553",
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

      {/* Slide-over: View Users */}
      {slideOver && (
        <div className="slideover-overlay" onClick={() => setSlideOver(null)}>
          <div
            className="slideover-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
              <div>
                <h3 style={{ fontFamily: "var(--font-space), system-ui, sans-serif", fontWeight: 700, color: "var(--text-primary)", fontSize: "1rem" }}>
                  {slideOver.name}
                </h3>
                <p style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Assigned Users</p>
              </div>
              <button
                onClick={() => setSlideOver(null)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}
              >
                <X size={18} />
              </button>
            </div>

            {assignedUsersForExpert(slideOver).length === 0 ? (
              <p style={{ color: "#4a5870", fontSize: "0.875rem" }}>No users assigned yet.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {assignedUsersForExpert(slideOver).map((u) => (
                  <div
                    key={u.id}
                    style={{
                      background: "var(--bg-elevated)",
                      border: "1px solid var(--border-default)",
                      borderRadius: "12px",
                      padding: "0.875rem",
                      display: "flex",
                      gap: "0.75rem",
                      alignItems: "center",
                    }}
                  >
                    <div
                      className="avatar"
                      style={{
                        background: "linear-gradient(135deg, #6366f1, #3b82f6)",
                        color: "white",
                      }}
                    >
                      {u.avatar}
                    </div>
                    <div style={{ flex: 1 }}>
                      <p style={{ fontWeight: 500, color: "var(--text-primary)", fontSize: "0.875rem" }}>{u.name}</p>
                      <p style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>{u.phone}</p>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.25rem" }}>
                      <span
                        className={GOAL_COLORS[u.goal]}
                        style={{ padding: "1px 8px", borderRadius: "999px", fontSize: "0.68rem", fontWeight: 500 }}
                      >
                        {u.goal}
                      </span>
                      <span className={u.status === "Active" ? "chip-active" : "chip-blocked"}>
                        {u.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
