"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/DashboardLayout";
import { users, experts, plans } from "@/lib/db";
import { GOAL_COLORS, SPEC_COLORS, formatDate } from "@/lib/utils";
import {
  ArrowLeft,
  Flame,
  Star,
  FileCheck,
  FileX,
  BarChart2,
  ClipboardList,
  Target,
  UserCheck,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div
        style={{
          background: "var(--bg-elevated)",
          border: "1px solid var(--border-subtle)",
          borderRadius: "10px",
          padding: "0.6rem 0.875rem",
        }}
      >
        <p style={{ color: "var(--text-secondary)", fontSize: "0.72rem" }}>{label}</p>
        <p style={{ color: "var(--accent-primary)", fontWeight: 700 }}>{payload[0].value} tasks</p>
      </div>
    );
  }
  return null;
};

export default function UserProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const user = users.find((u) => u.id === id);
  const [activeTab, setActiveTab] = useState<"overview" | "plan" | "progress" | "expert">("overview");
  const [assignedExpertId, setAssignedExpertId] = useState(user?.assignedExpertId ?? "");
  const [assignedPlanId, setAssignedPlanId] = useState(user?.assignedPlanId ?? "");

  if (!user) {
    return (
      <DashboardLayout>
        <div style={{ color: "var(--text-secondary)", padding: "2rem" }}>User not found.</div>
      </DashboardLayout>
    );
  }

  const assignedExpert = experts.find((e) => e.id === assignedExpertId);
  const assignedPlan = plans.find((p) => p.id === assignedPlanId);
  const progressData = user.weeklyProgress.map((count, i) => ({ day: DAYS[i], tasks: count }));
  const totalWeeklyTasks = user.weeklyProgress.reduce((s, n) => s + n, 0);

  const tabs = [
    { key: "overview", label: "Overview", icon: Target },
    { key: "plan", label: "Plan", icon: ClipboardList },
    { key: "progress", label: "Progress", icon: BarChart2 },
    { key: "expert", label: "Expert Assignment", icon: UserCheck },
  ];

  return (
    <DashboardLayout>
      {/* Back */}
      <button
        onClick={() => router.back()}
        className="btn-ghost"
        style={{ marginBottom: "1.5rem" }}
      >
        <ArrowLeft size={15} />
        Back to Users
      </button>

      <div style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: "1.5rem" }}>
        {/* Left Panel */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {/* User Card */}
          <div className="glow-card" style={{ padding: "1.5rem", textAlign: "center" }}>
            <div
              style={{
                width: "72px",
                height: "72px",
                borderRadius: "50%",
                background: "linear-gradient(135deg, var(--accent-primary), #3b82f6)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 1rem",
                fontSize: "1.5rem",
                fontWeight: 700,
                color: "white",
                boxShadow: "0 0 24px rgba(99,102,241,0.4)",
              }}
            >
              {user.avatar}
            </div>
            <h2
              style={{
                fontFamily: "'Space Grotesk', sans-serif",
                fontSize: "1.1rem",
                fontWeight: 700,
                color: "var(--text-primary)",
                marginBottom: "0.25rem",
              }}
            >
              {user.name}
            </h2>
            <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", marginBottom: "0.75rem" }}>
              {user.email}
            </p>
            <span
              className={GOAL_COLORS[user.goal]}
              style={{ padding: "3px 12px", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 600 }}
            >
              {user.goal}
            </span>
            <div
              style={{
                marginTop: "1rem",
                display: "flex",
                justifyContent: "center",
              }}
            >
              <span className={user.status === "Active" ? "chip-active" : "chip-blocked"}>
                {user.status}
              </span>
            </div>
          </div>

          {/* Info Card */}
          <div className="glow-card" style={{ padding: "1.25rem" }}>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.75rem",
              }}
            >
              {[
                { label: "Phone", value: user.phone },
                { label: "Joined", value: formatDate(user.joinDate) },
                { label: "BMI", value: user.bmi.toString() },
              ].map(({ label, value }) => (
                <div
                  key={label}
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
                >
                  <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>{label}</span>
                  <span style={{ fontSize: "0.82rem", color: "var(--text-primary)", fontWeight: 500 }}>
                    {value}
                  </span>
                </div>
              ))}
              <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: "0.75rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  {user.medicalCertUploaded ? (
                    <>
                      <FileCheck size={15} color="#4ade80" />
                      <span style={{ fontSize: "0.78rem", color: "#4ade80" }}>Medical Cert Uploaded</span>
                    </>
                  ) : (
                    <>
                      <FileX size={15} color="#f87171" />
                      <span style={{ fontSize: "0.78rem", color: "#f87171" }}>No Medical Cert</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Content */}
        <div>
          {/* Tabs */}
          <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.5rem" }}>
            {tabs.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                id={`tab-${key}`}
                className={`tab-btn ${activeTab === key ? "active" : ""}`}
                onClick={() => setActiveTab(key as typeof activeTab)}
                style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}
              >
                <Icon size={14} />
                {label}
              </button>
            ))}
          </div>

          {/* Overview Tab */}
          {activeTab === "overview" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1rem" }}>
              <div className="metric-card orange">
                <div
                  style={{
                    width: "40px",
                    height: "40px",
                    borderRadius: "10px",
                    background: "rgba(99,102,241,0.15)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: "0.75rem",
                  }}
                >
                  <Flame size={20} color="var(--accent-primary)" />
                </div>
                <p style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>Current Streak</p>
                <p style={{ fontSize: "2rem", fontWeight: 800, color: "var(--text-primary)", fontFamily: "'Space Grotesk', sans-serif", lineHeight: 1.2 }}>
                  {user.streak}
                </p>
                <p style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>days in a row</p>
              </div>
              <div className="metric-card blue">
                <div
                  style={{
                    width: "40px",
                    height: "40px",
                    borderRadius: "10px",
                    background: "rgba(99,102,241,0.15)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: "0.75rem",
                  }}
                >
                  <Star size={20} color="#6366f1" />
                </div>
                <p style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>Total Points</p>
                <p style={{ fontSize: "2rem", fontWeight: 800, color: "var(--text-primary)", fontFamily: "'Space Grotesk', sans-serif", lineHeight: 1.2 }}>
                  {user.totalPoints.toLocaleString()}
                </p>
                <p style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>lifetime earned</p>
              </div>
              <div className="metric-card green">
                <div
                  style={{
                    width: "40px",
                    height: "40px",
                    borderRadius: "10px",
                    background: "rgba(16,185,129,0.15)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: "0.75rem",
                  }}
                >
                  <BarChart2 size={20} color="#10b981" />
                </div>
                <p style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>BMI Index</p>
                <p style={{ fontSize: "2rem", fontWeight: 800, color: user.bmi > 27 ? "#f87171" : "#4ade80", fontFamily: "'Space Grotesk', sans-serif", lineHeight: 1.2 }}>
                  {user.bmi}
                </p>
                <p style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
                  {user.bmi > 27 ? "Overweight" : user.bmi < 18.5 ? "Underweight" : "Normal range"}
                </p>
              </div>
            </div>
          )}

          {/* Plan Tab */}
          {activeTab === "plan" && (
            <div className="glow-card" style={{ padding: "1.5rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
                <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, color: "var(--text-primary)" }}>
                  Assigned Plan
                </h3>
                <select
                  id="plan-select"
                  className="select-field"
                  value={assignedPlanId}
                  onChange={(e) => setAssignedPlanId(e.target.value)}
                >
                  <option value="">No Plan</option>
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              {assignedPlan ? (
                <>
                  <div
                    style={{
                      background: "rgba(99,102,241,0.08)",
                      border: "1px solid rgba(99,102,241,0.2)",
                      borderRadius: "12px",
                      padding: "1rem",
                      marginBottom: "1rem",
                    }}
                  >
                    <p style={{ color: "var(--accent-primary)", fontWeight: 600, marginBottom: "0.25rem" }}>{assignedPlan.name}</p>
                    <p style={{ color: "var(--text-secondary)", fontSize: "0.78rem" }}>{assignedPlan.tasks.length} tasks per day</p>
                  </div>
                  <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                    {assignedPlan.tasks.map((task, i) => (
                      <li
                        key={i}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.75rem",
                          padding: "0.65rem 1rem",
                          background: "var(--bg-base)",
                          borderRadius: "10px",
                          border: "1px solid var(--border-subtle)",
                        }}
                      >
                        <div
                          style={{
                            width: "22px",
                            height: "22px",
                            borderRadius: "6px",
                            background: "linear-gradient(135deg, var(--accent-primary), #3b82f6)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "0.65rem",
                            fontWeight: 700,
                            color: "white",
                            flexShrink: 0,
                          }}
                        >
                          {i + 1}
                        </div>
                        <span style={{ fontSize: "0.875rem", color: "var(--text-primary)" }}>{task}</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>No plan assigned. Select one from the dropdown above.</p>
              )}
            </div>
          )}

          {/* Progress Tab */}
          {activeTab === "progress" && (
            <div className="glow-card" style={{ padding: "1.5rem" }}>
              <div style={{ marginBottom: "1.25rem" }}>
                <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, color: "var(--text-primary)" }}>
                  7-Day Task Completion
                </h3>
                <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                  {totalWeeklyTasks} total tasks this week
                </p>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={progressData} barSize={32}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                  <XAxis dataKey="day" tick={{ fill: "var(--text-secondary)", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "var(--text-secondary)", fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(99,102,241,0.05)" }} />
                  <Bar dataKey="tasks" fill="url(#progressGradient)" radius={[6, 6, 0, 0]} />
                  <defs>
                    <linearGradient id="progressGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366f1" />
                      <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.5} />
                    </linearGradient>
                  </defs>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Expert Tab */}
          {activeTab === "expert" && (
            <div className="glow-card" style={{ padding: "1.5rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
                <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, color: "var(--text-primary)" }}>
                  Expert Assignment
                </h3>
                <select
                  id="expert-select"
                  className="select-field"
                  value={assignedExpertId}
                  onChange={(e) => setAssignedExpertId(e.target.value)}
                >
                  <option value="">No Expert</option>
                  {experts.map((e) => (
                    <option key={e.id} value={e.id}>{e.name} ({e.specialization})</option>
                  ))}
                </select>
              </div>
              {assignedExpert ? (
                <div
                  style={{
                    background: "var(--bg-base)",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: "14px",
                    padding: "1.25rem",
                    display: "flex",
                    gap: "1rem",
                    alignItems: "center",
                  }}
                >
                  <div
                    className="avatar"
                    style={{
                      width: "56px",
                      height: "56px",
                      fontSize: "1rem",
                      background: "linear-gradient(135deg, #6366f1, #a855f7)",
                      color: "white",
                    }}
                  >
                    {assignedExpert.avatar}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.3rem" }}>
                      <p style={{ fontWeight: 600, color: "var(--text-primary)" }}>{assignedExpert.name}</p>
                      {assignedExpert.isVerified && (
                        <span
                          style={{
                            background: "rgba(99,102,241,0.2)",
                            color: "#818cf8",
                            fontSize: "0.65rem",
                            padding: "1px 6px",
                            borderRadius: "999px",
                            fontWeight: 600,
                          }}
                        >
                          ✓ Verified
                        </span>
                      )}
                    </div>
                    <span
                      className={SPEC_COLORS[assignedExpert.specialization]}
                      style={{ padding: "2px 8px", borderRadius: "999px", fontSize: "0.72rem", fontWeight: 500 }}
                    >
                      {assignedExpert.specialization}
                    </span>
                    <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", marginTop: "0.4rem" }}>
                      {assignedExpert.phone} · ⭐ {assignedExpert.rating}
                    </p>
                  </div>
                </div>
              ) : (
                <p style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>
                  No expert assigned. Choose one from the dropdown above.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
