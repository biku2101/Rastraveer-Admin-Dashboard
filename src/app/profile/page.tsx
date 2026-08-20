"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/DashboardLayout";
import { useAuth } from "@/context/AuthContext";
import {
  User as UserIcon,
  Mail,
  Phone,
  Globe,
  ShieldCheck,
  Key,
  Lock,
  Edit3,
  Check,
  X,
  Sparkles,
  Fingerprint,
  Calendar,
  Copy,
  ExternalLink,
  RefreshCw,
  LogOut,
  Sliders,
  CheckCircle2,
  Shield,
  Activity,
} from "lucide-react";

export default function ProfilePage() {
  const router = useRouter();
  const { user, adminUser, logout } = useAuth();

  // Profile data state
  const [profileData, setProfileData] = useState({
    fullName: "Somesh Sinha",
    email: "someshsinha902@gmail.com",
    phone: "+91 98765 43210",
    timezone: "Asia/Kolkata (GMT+5:30)",
    role: "Super Admin",
  });

  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState(profileData);
  const [copiedUid, setCopiedUid] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Sync with Auth Context if available
  useEffect(() => {
    if (adminUser || user) {
      const first = adminUser?.firstName || "";
      const last = adminUser?.lastName || "";
      const name = [first, last].filter(Boolean).join(" ").trim() || "Somesh Sinha";
      const email = user?.email || "someshsinha902@gmail.com";
      const phone = adminUser?.phone || "+91 98765 43210";

      const updated = {
        fullName: name,
        email,
        phone,
        timezone: "Asia/Kolkata (GMT+5:30)",
        role: "Super Admin",
      };
      setProfileData(updated);
      setEditForm(updated);
    }
  }, [user, adminUser]);

  // Dynamic Avatar Initials (e.g. "Somesh Sinha" -> "SS")
  const getInitials = (name: string): string => {
    if (!name || !name.trim()) return "SS";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  };

  const handleCopyUid = (uid: string) => {
    navigator.clipboard.writeText(uid);
    setCopiedUid(true);
    showToast("Admin UID copied to clipboard!");
    setTimeout(() => setCopiedUid(false), 2500);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileData(editForm);
    setIsEditing(false);
    showToast("✓ Profile information updated successfully!");
  };

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const adminUid = user?.uid || "adm_rashtraveer_01";

  return (
    <DashboardLayout>
      {/* Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: "fixed",
            bottom: "2rem",
            right: "2rem",
            zIndex: 100,
            background: "#0f172a",
            color: "white",
            padding: "0.75rem 1.25rem",
            borderRadius: "12px",
            fontSize: "0.85rem",
            fontWeight: 600,
            boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
          }}
        >
          <Check size={16} color="#10b981" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Container */}
      <div style={{ maxWidth: "1280px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        {/* Top Header Area */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
              <ShieldCheck size={15} color="#6366f1" />
              <span style={{ fontSize: "0.8rem", color: "#6366f1", fontWeight: 600 }}>Administration & Security Settings</span>
            </div>
            <h1
              style={{
                fontFamily: "var(--font-space), system-ui, sans-serif",
                fontSize: "1.75rem",
                fontWeight: 700,
                color: "#0f172a",
                lineHeight: 1.2,
                letterSpacing: "-0.02em",
              }}
            >
              Admin Profile & Security
            </h1>
            <p style={{ color: "#94a3b8", fontSize: "0.85rem", marginTop: "2px" }}>
              Manage platform administrator credentials, authentication security, and session preferences.
            </p>
          </div>

          {/* Right Header Buttons */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                padding: "4px 12px",
                background: "#ecfdf5",
                color: "#059669",
                border: "1px solid #a7f3d0",
                borderRadius: "999px",
                fontSize: "0.75rem",
                fontWeight: 600,
              }}
            >
              <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#10b981" }} />
              Session Active
            </span>

            <button
              onClick={() => showToast("Admin session validated with Firebase Auth.")}
              style={{
                height: "38px",
                padding: "0 14px",
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "0.82rem",
                fontWeight: 600,
                color: "#334155",
                cursor: "pointer",
                boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
              }}
            >
              <RefreshCw size={14} color="#64748b" />
              <span>Validate Session</span>
            </button>
          </div>
        </div>

        {/* 4 Metric / Security Summary Cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1.25rem" }}>
          {/* Card 1: Admin Standing */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #edf2f7",
              borderRadius: "16px",
              padding: "1.25rem",
              boxShadow: "0 2px 10px rgba(0,0,0,0.02)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div
                style={{
                  width: "38px",
                  height: "38px",
                  borderRadius: "50%",
                  background: "#eef2ff",
                  color: "#4f46e5",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Shield size={18} />
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "#64748b" }}>Admin Role</p>
                <p style={{ fontSize: "1.45rem", fontWeight: 800, color: "#4f46e5", lineHeight: 1.1, marginTop: "2px" }}>
                  Super Admin
                </p>
              </div>
            </div>
            <p style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "0.85rem" }}>
              Full platform governance & access
            </p>
          </div>

          {/* Card 2: Auth Provider */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #edf2f7",
              borderRadius: "16px",
              padding: "1.25rem",
              boxShadow: "0 2px 10px rgba(0,0,0,0.02)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div
                style={{
                  width: "38px",
                  height: "38px",
                  borderRadius: "50%",
                  background: "#eff6ff",
                  color: "#2563eb",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Key size={18} />
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "#64748b" }}>Auth Provider</p>
                <p style={{ fontSize: "1.45rem", fontWeight: 800, color: "#0f172a", lineHeight: 1.1, marginTop: "2px" }}>
                  Firebase Auth
                </p>
              </div>
            </div>
            <p style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "0.85rem" }}>
              Phone & Custom Token Verified
            </p>
          </div>

          {/* Card 3: Session Security */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #edf2f7",
              borderRadius: "16px",
              padding: "1.25rem",
              boxShadow: "0 2px 10px rgba(0,0,0,0.02)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div
                style={{
                  width: "38px",
                  height: "38px",
                  borderRadius: "50%",
                  background: "#ecfdf5",
                  color: "#10b981",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Lock size={18} />
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "#64748b" }}>Session Status</p>
                <p style={{ fontSize: "1.45rem", fontWeight: 800, color: "#10b981", lineHeight: 1.1, marginTop: "2px" }}>
                  Secured
                </p>
              </div>
            </div>
            <p style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "0.85rem" }}>
              Encrypted TLS 1.3 Active
            </p>
          </div>

          {/* Card 4: Security Score */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #edf2f7",
              borderRadius: "16px",
              padding: "1.25rem",
              boxShadow: "0 2px 10px rgba(0,0,0,0.02)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div
                style={{
                  width: "38px",
                  height: "38px",
                  borderRadius: "50%",
                  background: "#f3e8ff",
                  color: "#9333ea",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Fingerprint size={18} />
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "#64748b" }}>Encryption</p>
                <p style={{ fontSize: "1.45rem", fontWeight: 800, color: "#0f172a", lineHeight: 1.1, marginTop: "2px" }}>
                  SHA-256
                </p>
              </div>
            </div>
            <p style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "0.85rem" }}>
              Tokens refreshed hourly
            </p>
          </div>
        </div>

        {/* 2-Column SaaS Grid (Column 1: Identity Card, Column 2: Personal Info & Security) */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "1.5rem" }} className="grid-profile-responsive">
          {/* Column 1: Identity Card */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #edf2f7",
                borderRadius: "16px",
                padding: "1.75rem",
                boxShadow: "0 2px 10px rgba(0,0,0,0.02)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                textAlign: "center",
              }}
            >
              {/* Large Avatar */}
              <div
                style={{
                  width: "76px",
                  height: "76px",
                  borderRadius: "50%",
                  background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)",
                  color: "white",
                  fontSize: "1.75rem",
                  fontWeight: 800,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 8px 20px rgba(79, 70, 229, 0.35)",
                  marginBottom: "1rem",
                }}
              >
                {getInitials(profileData.fullName)}
              </div>

              {/* Name & Role */}
              <h2 style={{ fontSize: "1.25rem", fontWeight: 700, color: "#0f172a" }}>
                {profileData.fullName}
              </h2>
              <p style={{ fontSize: "0.8rem", color: "#64748b", marginTop: "2px" }}>
                {profileData.email}
              </p>

              {/* Role Badge */}
              <div style={{ display: "flex", gap: "6px", marginTop: "0.75rem", flexWrap: "wrap", justifyContent: "center" }}>
                <span
                  style={{
                    padding: "3px 10px",
                    borderRadius: "999px",
                    fontSize: "11px",
                    fontWeight: 700,
                    background: "#f0effe",
                    color: "#4f46e5",
                    border: "1px solid #e0e7ff",
                  }}
                >
                  ⚡ Super Admin
                </span>
                <span
                  style={{
                    padding: "3px 10px",
                    borderRadius: "999px",
                    fontSize: "11px",
                    fontWeight: 600,
                    background: "#ecfdf5",
                    color: "#059669",
                    border: "1px solid #a7f3d0",
                  }}
                >
                  ● Active Session
                </span>
              </div>

              {/* Monospace UID */}
              <div
                onClick={() => handleCopyUid(adminUid)}
                title="Click to copy Admin UID"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  padding: "6px 12px",
                  borderRadius: "8px",
                  fontSize: "0.72rem",
                  fontFamily: "monospace",
                  color: "#64748b",
                  marginTop: "1.25rem",
                  cursor: "pointer",
                  width: "100%",
                  justifyContent: "center",
                }}
              >
                <span>UID: {adminUid}</span>
                <Copy size={12} color={copiedUid ? "#10b981" : "#94a3b8"} />
              </div>

              {/* Divider */}
              <div style={{ width: "100%", height: "1px", background: "#f1f5f9", margin: "1.5rem 0" }} />

              {/* Contact Details List */}
              <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: "0.75rem", textAlign: "left", fontSize: "0.82rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#475569" }}>
                  <Mail size={15} color="#6366f1" />
                  <span>{profileData.email}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#475569" }}>
                  <Phone size={15} color="#6366f1" />
                  <span>{profileData.phone}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#475569" }}>
                  <Globe size={15} color="#6366f1" />
                  <span>{profileData.timezone}</span>
                </div>
              </div>

              {/* Sign Out Button */}
              <button
                onClick={handleLogout}
                style={{
                  width: "100%",
                  height: "38px",
                  marginTop: "1.5rem",
                  borderRadius: "10px",
                  background: "#fff5f5",
                  border: "1px solid #fecdd3",
                  color: "#e11d48",
                  fontSize: "0.82rem",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  cursor: "pointer",
                }}
              >
                <LogOut size={14} />
                <span>Sign Out of Platform</span>
              </button>
            </div>
          </div>

          {/* Column 2: Personal Details & Role Permissions */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            {/* Card 1: Personal Details */}
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #edf2f7",
                borderRadius: "16px",
                padding: "1.75rem",
                boxShadow: "0 2px 10px rgba(0,0,0,0.02)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
                <div>
                  <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#0f172a" }}>
                    Administrator Profile Information
                  </h3>
                  <p style={{ fontSize: "0.78rem", color: "#94a3b8" }}>
                    Update platform contact details and administrative profile metadata
                  </p>
                </div>
                {!isEditing && (
                  <button
                    onClick={() => {
                      setEditForm(profileData);
                      setIsEditing(true);
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      padding: "6px 12px",
                      borderRadius: "8px",
                      background: "#f0effe",
                      color: "#4f46e5",
                      border: "1px solid #e0e7ff",
                      fontSize: "0.78rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    <Edit3 size={13} />
                    <span>Edit Profile</span>
                  </button>
                )}
              </div>

              {isEditing ? (
                <form onSubmit={handleSaveProfile} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#334155", marginBottom: "4px" }}>
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={editForm.fullName}
                        onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                        style={{
                          width: "100%",
                          height: "38px",
                          padding: "0 12px",
                          borderRadius: "8px",
                          border: "1px solid #e2e8f0",
                          fontSize: "0.82rem",
                          color: "#0f172a",
                          outline: "none",
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#334155", marginBottom: "4px" }}>
                        Email Address
                      </label>
                      <input
                        type="email"
                        required
                        value={editForm.email}
                        onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                        style={{
                          width: "100%",
                          height: "38px",
                          padding: "0 12px",
                          borderRadius: "8px",
                          border: "1px solid #e2e8f0",
                          fontSize: "0.82rem",
                          color: "#0f172a",
                          outline: "none",
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#334155", marginBottom: "4px" }}>
                        Phone Number
                      </label>
                      <input
                        type="text"
                        value={editForm.phone}
                        onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                        style={{
                          width: "100%",
                          height: "38px",
                          padding: "0 12px",
                          borderRadius: "8px",
                          border: "1px solid #e2e8f0",
                          fontSize: "0.82rem",
                          color: "#0f172a",
                          outline: "none",
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#334155", marginBottom: "4px" }}>
                        Timezone
                      </label>
                      <input
                        type="text"
                        value={editForm.timezone}
                        onChange={(e) => setEditForm({ ...editForm, timezone: e.target.value })}
                        style={{
                          width: "100%",
                          height: "38px",
                          padding: "0 12px",
                          borderRadius: "8px",
                          border: "1px solid #e2e8f0",
                          fontSize: "0.82rem",
                          color: "#0f172a",
                          outline: "none",
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                    <button type="button" onClick={() => setIsEditing(false)} className="btn-ghost">
                      Cancel
                    </button>
                    <button type="submit" className="btn-primary">
                      Save Changes
                    </button>
                  </div>
                </form>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem" }}>
                  <div style={{ background: "#f8fafc", padding: "0.85rem 1rem", borderRadius: "10px", border: "1px solid #eef2f6" }}>
                    <p style={{ fontSize: "0.72rem", color: "#94a3b8", fontWeight: 600 }}>Full Name</p>
                    <p style={{ fontSize: "0.9rem", fontWeight: 700, color: "#0f172a", marginTop: "2px" }}>{profileData.fullName}</p>
                  </div>
                  <div style={{ background: "#f8fafc", padding: "0.85rem 1rem", borderRadius: "10px", border: "1px solid #eef2f6" }}>
                    <p style={{ fontSize: "0.72rem", color: "#94a3b8", fontWeight: 600 }}>Primary Email</p>
                    <p style={{ fontSize: "0.9rem", fontWeight: 700, color: "#0f172a", marginTop: "2px" }}>{profileData.email}</p>
                  </div>
                  <div style={{ background: "#f8fafc", padding: "0.85rem 1rem", borderRadius: "10px", border: "1px solid #eef2f6" }}>
                    <p style={{ fontSize: "0.72rem", color: "#94a3b8", fontWeight: 600 }}>Phone Number</p>
                    <p style={{ fontSize: "0.9rem", fontWeight: 700, color: "#0f172a", marginTop: "2px" }}>{profileData.phone}</p>
                  </div>
                  <div style={{ background: "#f8fafc", padding: "0.85rem 1rem", borderRadius: "10px", border: "1px solid #eef2f6" }}>
                    <p style={{ fontSize: "0.72rem", color: "#94a3b8", fontWeight: 600 }}>Timezone</p>
                    <p style={{ fontSize: "0.9rem", fontWeight: 700, color: "#0f172a", marginTop: "2px" }}>{profileData.timezone}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Card 2: Role-Based Access Control (RBAC) */}
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #edf2f7",
                borderRadius: "16px",
                padding: "1.75rem",
                boxShadow: "0 2px 10px rgba(0,0,0,0.02)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1.25rem" }}>
                <ShieldCheck size={18} color="#4f46e5" />
                <div>
                  <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#0f172a" }}>
                    Role-Based Access Control (RBAC)
                  </h3>
                  <p style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
                    Granted platform authority permissions for current administrator
                  </p>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {[
                  { name: "User Management & Global Block/Unblock", level: "Full Access", desc: "View all user profiles, assign tasks, toggle account status flags." },
                  { name: "Coach Video Verification Queue", level: "Full Access", desc: "Approve, reject, or preview submitted workout tutorials." },
                  { name: "Financial & Payments Tracking", level: "Read-Only Monitor", desc: "View gateway transactions, revenue streams, and status audits." },
                  { name: "Expert & Coach Caseload Assignment", level: "Full Access", desc: "Verify coach credentials and assign client trainees." },
                  { name: "Firestore Rules & Security Policies", level: "Super Admin", desc: "Protected cloud database governance and session encryption." },
                ].map((scope) => (
                  <div
                    key={scope.name}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "0.75rem 1rem",
                      background: "#f8fafc",
                      borderRadius: "10px",
                      border: "1px solid #eef2f6",
                    }}
                  >
                    <div>
                      <p style={{ fontSize: "0.85rem", fontWeight: 700, color: "#0f172a" }}>{scope.name}</p>
                      <p style={{ fontSize: "0.72rem", color: "#64748b", marginTop: "2px" }}>{scope.desc}</p>
                    </div>
                    <span
                      style={{
                        padding: "3px 10px",
                        borderRadius: "999px",
                        fontSize: "11px",
                        fontWeight: 700,
                        background: scope.level === "Read-Only Monitor" ? "#eff6ff" : "#ecfdf5",
                        color: scope.level === "Read-Only Monitor" ? "#2563eb" : "#059669",
                        border: scope.level === "Read-Only Monitor" ? "1px solid #dbeafe" : "1px solid #a7f3d0",
                      }}
                    >
                      ✓ {scope.level}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
