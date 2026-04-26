"use client";

import DashboardLayout from "@/components/DashboardLayout";
import { users, experts } from "@/lib/db";
import { GOAL_COLORS, formatDate } from "@/lib/utils";
import {
  Users,
  Activity,
  CheckCircle,
  UserCheck,
  TrendingUp,
  ArrowUpRight,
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

const goalCounts = [
  "Weight Loss",
  "Muscle Building",
  "Endurance",
  "Flexibility",
  "Mental Wellness",
].map((goal) => ({
  goal: goal.split(" ")[0],
  fullGoal: goal,
  count: users.filter((u) => u.goal === goal).length,
}));

const activeToday = users.filter((u) => u.status === "Active").length;
const tasksCompleted = users.reduce(
  (sum, u) => sum + u.weeklyProgress.reduce((s, n) => s + n, 0),
  0
);
const recentSignups = [...users]
  .sort((a, b) => new Date(b.joinDate).getTime() - new Date(a.joinDate).getTime())
  .slice(0, 10);

const metrics = [
  {
    label: "Total Users",
    value: users.length,
    icon: Users,
    color: "blue",
    accent: "var(--accent-primary)",
    sub: "+3 this week",
  },
  {
    label: "Active Today",
    value: activeToday,
    icon: Activity,
    color: "blue",
    accent: "#6366f1",
    sub: `${Math.round((activeToday / users.length) * 100)}% of total`,
  },
  {
    label: "Tasks Completed",
    value: tasksCompleted,
    icon: CheckCircle,
    color: "green",
    accent: "#10b981",
    sub: "All time",
  },
  {
    label: "Total Experts",
    value: experts.length,
    icon: UserCheck,
    color: "purple",
    accent: "#a855f7",
    sub: `${experts.filter((e) => e.isVerified).length} verified`,
  },
];

// Custom Tooltip for Bar Chart
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div
        style={{
          background: "var(--bg-card)",
          border: "1px solid var(--border-default)",
          borderRadius: "10px",
          padding: "0.75rem 1rem",
        }}
      >
        <p style={{ color: "var(--text-secondary)", fontSize: "0.75rem", marginBottom: "2px" }}>{label}</p>
        <p style={{ color: "var(--accent-primary)", fontWeight: 700, fontSize: "1.1rem" }}>{payload[0].value} users</p>
      </div>
    );
  }
  return null;
};

export default function DashboardPage() {
  return (
    <DashboardLayout>
      {/* Header */}
      <div style={{ marginBottom: "2rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
          <TrendingUp size={18} color="var(--accent-primary)" />
          <p style={{ fontSize: "0.8rem", color: "var(--accent-primary)", fontWeight: 500 }}>Analytics Overview</p>
        </div>
        <h1
          style={{
            fontFamily: "var(--font-space), system-ui, sans-serif",
            fontSize: "1.75rem",
            fontWeight: 700,
            color: "var(--text-primary)",
          }}
        >
          Dashboard
        </h1>
        <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginTop: "0.25rem" }}>
          Welcome back, Admin. Here&apos;s what&apos;s happening today.
        </p>
      </div>

      {/* Metric Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: "1rem",
          marginBottom: "1.5rem",
        }}
      >
        {metrics.map(({ label, value, icon: Icon, color, accent, sub }) => (
          <div key={label} className={`metric-card ${color}`}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
              }}
            >
              <div>
                <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)", marginBottom: "0.4rem" }}>
                  {label}
                </p>
                <p
                  style={{
                    fontSize: "2rem",
                    fontWeight: 800,
                    color: "var(--text-primary)",
                    fontFamily: "var(--font-space), system-ui, sans-serif",
                    lineHeight: 1,
                  }}
                >
                  {value}
                </p>
                <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "0.4rem" }}>{sub}</p>
              </div>
              <div
                style={{
                  width: "44px",
                  height: "44px",
                  borderRadius: "12px",
                  background: `${accent}20`,
                  border: `1px solid ${accent}30`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon size={20} color={accent} />
              </div>
            </div>
            <div style={{ marginTop: "1rem", display: "flex", alignItems: "center", gap: "0.3rem" }}>
              <ArrowUpRight size={12} color="#4ade80" />
              <span style={{ fontSize: "0.72rem", color: "#4ade80" }}>Live data</span>
            </div>
          </div>
        ))}
      </div>

      {/* Charts + Table Row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
        {/* Bar Chart */}
        <div
          className="glow-card"
          style={{ padding: "1.5rem" }}
        >
          <div style={{ marginBottom: "1.25rem" }}>
            <h3
              style={{
                fontSize: "1rem",
                fontWeight: 600,
                color: "var(--text-primary)",
                fontFamily: "var(--font-space), system-ui, sans-serif",
              }}
            >
              User Goal Distribution
            </h3>
            <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
              Breakdown by fitness objective
            </p>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={goalCounts} barSize={32}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#1e2d45"
                vertical={false}
              />
              <XAxis
                dataKey="goal"
                tick={{ fill: "#8b9cc4", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "#8b9cc4", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(99,102,241,0.05)" }} />
              <Bar
                dataKey="count"
                fill="url(#barGradient)"
                radius={[6, 6, 0, 0]}
              />
              <defs>
                <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.6} />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Quick stats right side */}
        <div className="glow-card" style={{ padding: "1.5rem" }}>
          <h3
            style={{
              fontSize: "1rem",
              fontWeight: 600,
              color: "var(--text-primary)",
              fontFamily: "'Space Grotesk', sans-serif",
              marginBottom: "1.25rem",
            }}
          >
            Goal Breakdown
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {goalCounts.map((g) => (
              <div key={g.fullGoal}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: "4px",
                  }}
                >
                  <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>{g.fullGoal}</span>
                  <span style={{ fontSize: "0.8rem", color: "var(--text-primary)", fontWeight: 600 }}>
                    {g.count}
                  </span>
                </div>
                <div
                  style={{
                    height: "6px",
                    background: "var(--border-subtle)",
                    borderRadius: "999px",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${(g.count / users.length) * 100}%`,
                      background: "linear-gradient(90deg, #6366f1, #3b82f6)",
                      borderRadius: "999px",
                      transition: "width 1s ease",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Signups Table */}
      <div className="glow-card" style={{ padding: "1.5rem", marginTop: "1.5rem" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "1.25rem",
          }}
        >
          <div>
            <h3
              style={{
                fontSize: "1rem",
                fontWeight: 600,
                color: "var(--text-primary)",
                fontFamily: "var(--font-space), system-ui, sans-serif",
              }}
            >
              Recent Signups
            </h3>
            <p style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>Last 10 registered users</p>
          </div>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Goal</th>
                <th>BMI</th>
                <th>Joined</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {recentSignups.map((user) => (
                <tr key={user.id}>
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
                      <div>
                        <p style={{ fontWeight: 500, color: "var(--text-primary)" }}>{user.name}</p>
                        <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>{user.phone}</p>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span
                      className={GOAL_COLORS[user.goal]}
                      style={{ padding: "2px 10px", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 500 }}
                    >
                      {user.goal}
                    </span>
                  </td>
                  <td>
                    <span style={{ color: "var(--text-primary)", fontWeight: 500 }}>{user.bmi}</span>
                  </td>
                  <td style={{ color: "var(--text-secondary)", fontSize: "0.82rem" }}>
                    {formatDate(user.joinDate)}
                  </td>
                  <td>
                    <span className={user.status === "Active" ? "chip-active" : "chip-blocked"}>
                      {user.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
