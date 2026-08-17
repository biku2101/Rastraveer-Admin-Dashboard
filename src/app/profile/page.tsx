"use client";

import { useState, useRef, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { User as UserIcon, Mail, Shield, Key, Camera, Phone, MapPin } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function ProfilePage() {
  const { adminUser } = useAuth();
  const [form, setForm] = useState({
    name: "Somesh Sinha",
    email: "admin@rashtraveer.in",
    phone: "+91 9876543210",
    timezone: "Asia/Kolkata",
    password: "",
    newPassword: "",
    avatarUrl: "",
  });

  useEffect(() => {
    if (adminUser) {
      const fullName = [adminUser.firstName, adminUser.lastName].filter(Boolean).join(" ");
      setForm((prev) => ({
        ...prev,
        name: fullName || "Somesh Sinha",
        email: adminUser.email || prev.email,
        phone: adminUser.phone || prev.phone,
      }));
    }
  }, [adminUser]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [isEditing, setIsEditing] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    // Simulate API call
    await new Promise((r) => setTimeout(r, 800));
    setSaving(false);
    setMessage("Profile details updated successfully.");
    setForm({ ...form, password: "", newPassword: "" });
    setIsEditing(false);
  };

  const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const imageUrl = URL.createObjectURL(file);
      setForm({ ...form, avatarUrl: imageUrl });
    }
  };

  return (
    <DashboardLayout>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "2rem" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
              <UserIcon size={18} color="var(--accent-primary)" />
              <p style={{ fontSize: "0.8rem", color: "var(--accent-secondary)", fontWeight: 500 }}>Settings</p>
            </div>
            <h1
              style={{
                fontFamily: "var(--font-space), system-ui, sans-serif",
                fontSize: "1.75rem",
                fontWeight: 700,
                color: "var(--text-primary)",
              }}
            >
              Profile Management
            </h1>
            <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginTop: "0.25rem" }}>
              Update your administrative details and security credentials.
            </p>
          </div>
          {!isEditing && (
            <button className="btn-primary" onClick={() => setIsEditing(true)}>
              Edit Profile
            </button>
          )}
        </div>

      <div style={{ maxWidth: "600px" }}>
        <div className="glow-card" style={{ padding: "2rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "1.5rem", marginBottom: "2rem" }}>
            <div
              style={{
                width: "80px",
                height: "80px",
                borderRadius: "20px",
                background: form.avatarUrl ? "transparent" : "var(--accent-primary)",
                backgroundImage: form.avatarUrl ? `url(${form.avatarUrl})` : "none",
                backgroundSize: "cover",
                backgroundPosition: "center",
                color: "white",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "1.75rem",
                fontWeight: "bold",
                position: "relative",
              }}
            >
              {!form.avatarUrl && "SA"}
              <button
                type="button"
                className="btn-ghost"
                onClick={() => { if(isEditing) fileInputRef.current?.click(); }}
                style={{
                  position: "absolute",
                  bottom: "-6px",
                  right: "-6px",
                  background: "var(--bg-card)",
                  border: "1px solid var(--border-default)",
                  borderRadius: "50%",
                  width: "28px",
                  height: "28px",
                  display: isEditing ? "flex" : "none",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: 0,
                  boxShadow: "0 2px 5px rgba(0,0,0,0.1)"
                }}
              >
                <Camera size={12} color="var(--text-primary)" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: "none" }}
                onChange={handleAvatarSelect}
              />
            </div>
            <div>
              <p style={{ fontWeight: 600, color: "var(--text-primary)", fontSize: "1.2rem" }}>{form.name}</p>
              <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", marginTop: "0.25rem" }}>
                <Shield size={14} color="var(--accent-primary)" />
                <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Platform Administrator</span>
              </div>
            </div>
          </div>

          <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            {/* Form Fields */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "0.4rem" }}>Full Name</label>
                <div style={{ position: "relative" }}>
                  <UserIcon size={16} color="var(--text-muted)" style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)" }} />
                  <input
                    className="input-field"
                    style={{ paddingLeft: "2.75rem", opacity: isEditing ? 1 : 0.6 }}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    disabled={!isEditing}
                  />
                </div>
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "0.4rem" }}>Email Address</label>
                <div style={{ position: "relative" }}>
                  <Mail size={16} color="var(--text-muted)" style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)" }} />
                  <input
                    className="input-field"
                    type="email"
                    style={{ paddingLeft: "2.75rem", opacity: isEditing ? 1 : 0.6 }}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    disabled={!isEditing}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "0.4rem" }}>Phone Number</label>
                <div style={{ position: "relative" }}>
                  <Phone size={16} color="var(--text-muted)" style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)" }} />
                  <input
                    className="input-field"
                    style={{ paddingLeft: "2.75rem", opacity: isEditing ? 1 : 0.6 }}
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    disabled={!isEditing}
                  />
                </div>
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "0.4rem" }}>Timezone</label>
                <div style={{ position: "relative" }}>
                  <MapPin size={16} color="var(--text-muted)" style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)" }} />
                  <input
                    className="input-field"
                    style={{ paddingLeft: "2.75rem", opacity: isEditing ? 1 : 0.6 }}
                    value={form.timezone}
                    onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                    disabled={!isEditing}
                  />
                </div>
              </div>
            </div>

            {isEditing && (
              <>
                <hr style={{ border: "none", borderTop: "1px solid var(--border-subtle)", margin: "0.5rem 0" }} />

                <div>
                  <label style={{ display: "block", fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "0.4rem" }}>Current Password (to confirm changes)</label>
                  <div style={{ position: "relative" }}>
                    <Key size={16} color="var(--text-muted)" style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)" }} />
                    <input
                      className="input-field"
                      type="password"
                      placeholder="••••••••"
                      style={{ paddingLeft: "2.75rem" }}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "0.4rem" }}>New Password (optional)</label>
                  <div style={{ position: "relative" }}>
                    <Key size={16} color="var(--text-muted)" style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)" }} />
                    <input
                      className="input-field"
                      type="password"
                      placeholder="Leave blank to keep current"
                      style={{ paddingLeft: "2.75rem" }}
                      value={form.newPassword}
                      onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                    />
                  </div>
                </div>

                <div style={{ display: "flex", gap: "1rem", marginTop: "0.5rem" }}>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setIsEditing(false)}
                    style={{ flex: 1, justifyContent: "center" }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={saving}
                    style={{ flex: 1, justifyContent: "center", opacity: saving ? 0.7 : 1 }}
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
