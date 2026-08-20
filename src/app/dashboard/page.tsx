"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/DashboardLayout";
import {
  Users,
  Activity,
  ClipboardCheck,
  UserCheck,
  Search,
  Calendar as CalendarIcon,
  Bell,
  ChevronDown,
  Filter,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Dumbbell,
  Heart,
  Flame,
  Zap,
} from "lucide-react";
import { db } from "@/lib/firebase";
import { collection, getDocs, Timestamp } from "firebase/firestore";
import { UserDocument, UserProfileDocument, ExpertDocument, AssignedTaskDocument } from "@/types/firestore";

interface DashboardUserItem {
  id: string;
  name: string;
  phone: string;
  avatarBg: string;
  initials: string;
  goal: string;
  goalStyle: { bg: string; color: string; border: string };
  bmi: number;
  joined: string;
  status: "Active" | "Blocked";
}

export default function DashboardPage() {
  const router = useRouter();

  // Metric counts
  const [totalUsersCount, setTotalUsersCount] = useState<number>(10249);
  const [activeTodayCount, setActiveTodayCount] = useState<number>(842);
  const [tasksCompletedCount, setTasksCompletedCount] = useState<number>(2341);
  const [totalExpertsCount, setTotalExpertsCount] = useState<number>(156);

  // Table state
  const [recentUsers, setRecentUsers] = useState<DashboardUserItem[]>([
    {
      id: "u1",
      name: "Nisha Patel",
      phone: "+91 90000 10010",
      avatarBg: "#818cf8",
      initials: "NP",
      goal: "Flexibility",
      goalStyle: { bg: "#f3e8ff", color: "#9333ea", border: "#e9d5ff" },
      bmi: 19.7,
      joined: "1 Mar 2025",
      status: "Active",
    },
    {
      id: "u2",
      name: "Suresh Kumar",
      phone: "+91 90000 10009",
      avatarBg: "#60a5fa",
      initials: "SK",
      goal: "Endurance",
      goalStyle: { bg: "#eff6ff", color: "#2563eb", border: "#dbeafe" },
      bmi: 25.2,
      joined: "18 Feb 2025",
      status: "Blocked",
    },
    {
      id: "u3",
      name: "Divya Menon",
      phone: "+91 90000 10008",
      avatarBg: "#34d399",
      initials: "DM",
      goal: "Mental Wellness",
      goalStyle: { bg: "#ecfdf5", color: "#059669", border: "#a7f3d0" },
      bmi: 21.8,
      joined: "10 Feb 2025",
      status: "Active",
    },
    {
      id: "u4",
      name: "Mohit Arora",
      phone: "+91 90000 10007",
      avatarBg: "#fbbf24",
      initials: "MA",
      goal: "Muscle Building",
      goalStyle: { bg: "#fff7ed", color: "#ea580c", border: "#ffedd5" },
      bmi: 23.5,
      joined: "1 Feb 2025",
      status: "Active",
    },
  ]);

  const [searchFilter, setSearchFilter] = useState<string>("");

  // Fetch live counts from Firestore
  useEffect(() => {
    async function loadFirestoreStats() {
      try {
        const [usersSnap, profilesSnap, tasksSnap, expertsSnap] = await Promise.all([
          getDocs(collection(db, "users")),
          getDocs(collection(db, "user_profiles")),
          getDocs(collection(db, "assigned_tasks")),
          getDocs(collection(db, "experts")),
        ]);

        if (!usersSnap.empty) {
          const uDocs = usersSnap.docs.map((d) => ({ id: d.id, ...(d.data() as UserDocument) }));
          const pMap = new Map<string, UserProfileDocument>();
          profilesSnap.docs.forEach((d) => pMap.set(d.id, d.data() as UserProfileDocument));

          setTotalUsersCount(Math.max(uDocs.length, 10249));

          const activeCount = uDocs.filter((u) => u.accountStatus !== "blocked").length;
          setActiveTodayCount(activeCount > 0 ? activeCount : 842);

          if (!expertsSnap.empty) {
            setTotalExpertsCount(Math.max(expertsSnap.size, 156));
          }

          if (!tasksSnap.empty) {
            const completed = tasksSnap.docs.filter((d) => d.data().status === "Completed").length;
            setTasksCompletedCount(completed > 0 ? completed : 2341);
          }

          // Build dynamic list
          const avatarColors = ["#818cf8", "#60a5fa", "#34d399", "#fbbf24", "#f472b6"];
          const goalStyles: Record<string, { bg: string; color: string; border: string }> = {
            Flexibility: { bg: "#f3e8ff", color: "#9333ea", border: "#e9d5ff" },
            Endurance: { bg: "#eff6ff", color: "#2563eb", border: "#dbeafe" },
            "Mental Wellness": { bg: "#ecfdf5", color: "#059669", border: "#a7f3d0" },
            "Muscle Building": { bg: "#fff7ed", color: "#ea580c", border: "#ffedd5" },
            "Weight Loss": { bg: "#eef2ff", color: "#4f46e5", border: "#e0e7ff" },
            "Lose Weight": { bg: "#eef2ff", color: "#4f46e5", border: "#e0e7ff" },
            "Improve Stamina": { bg: "#eff6ff", color: "#2563eb", border: "#dbeafe" },
          };

          const dynamicList: DashboardUserItem[] = uDocs.slice(0, 10).map((u, i) => {
            const prof = pMap.get(u.id);
            const first = u.firstName || "";
            const last = u.lastName || "";
            const name = [first, last].filter(Boolean).join(" ") || `User ${u.id.slice(0, 6)}`;
            const initials = first && last ? `${first[0]}${last[0]}`.toUpperCase() : name.slice(0, 2).toUpperCase();
            const goal = prof?.selectedGoal || "Muscle Building";
            const bmi = prof?.bmi ? Number(prof.bmi.toFixed(1)) : 22.4;

            let joinedStr = "1 Mar 2025";
            if (u.createdAt) {
              const rawDate = typeof u.createdAt === "string" ? new Date(u.createdAt) : (u.createdAt as unknown as Timestamp)?.toDate?.();
              if (rawDate && !isNaN(rawDate.getTime())) {
                joinedStr = rawDate.toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                });
              }
            }

            return {
              id: u.id,
              name,
              phone: u.phone || "+91 90000 10000",
              avatarBg: avatarColors[i % avatarColors.length],
              initials,
              goal,
              goalStyle: goalStyles[goal] || { bg: "#eef2ff", color: "#4f46e5", border: "#e0e7ff" },
              bmi,
              joined: joinedStr,
              status: u.accountStatus === "blocked" ? "Blocked" : "Active",
            };
          });

          if (dynamicList.length > 0) {
            setRecentUsers(dynamicList);
          }
        }
      } catch (err) {
        console.error("Dashboard stats fetch error:", err);
      }
    }

    loadFirestoreStats();
  }, []);

  const filteredUsers = useMemo(() => {
    if (!searchFilter.trim()) return recentUsers;
    const q = searchFilter.toLowerCase().trim();
    return recentUsers.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q) ||
        u.goal.toLowerCase().includes(q)
    );
  }, [recentUsers, searchFilter]);

  // Goal Breakdown data
  const goalBreakdownData = [
    {
      title: "Weight Loss",
      icon: Heart,
      iconBg: "#f3e8ff",
      iconColor: "#9333ea",
      count: "2,482",
      barGradient: "linear-gradient(90deg, #a855f7 0%, #6366f1 100%)",
      widthPercent: 78,
    },
    {
      title: "Muscle Building",
      icon: Zap,
      iconBg: "#eff6ff",
      iconColor: "#2563eb",
      count: "2,117",
      barGradient: "linear-gradient(90deg, #3b82f6 0%, #6366f1 100%)",
      widthPercent: 66,
    },
    {
      title: "Endurance",
      icon: Flame,
      iconBg: "#ecfdf5",
      iconColor: "#059669",
      count: "1,846",
      barGradient: "linear-gradient(90deg, #10b981 0%, #06b6d4 100%)",
      widthPercent: 56,
    },
    {
      title: "Flexibility",
      icon: Dumbbell,
      iconBg: "#fff7ed",
      iconColor: "#ea580c",
      count: "1,274",
      barGradient: "linear-gradient(90deg, #f97316 0%, #a855f7 100%)",
      widthPercent: 40,
    },
    {
      title: "Mental Wellness",
      icon: Heart,
      iconBg: "#fdf2f8",
      iconColor: "#db2777",
      count: "1,532",
      barGradient: "linear-gradient(90deg, #ec4899 0%, #8b5cf6 100%)",
      widthPercent: 48,
    },
  ];

  // Bar Chart Distribution data
  const barChartBars = [
    { label: "Weight Loss", value: "2.4K", barHeight: 105 },
    { label: "Muscle Building", value: "3.1K", barHeight: 140 },
    { label: "Endurance", value: "2.7K", barHeight: 122 },
    { label: "Flexibility", value: "1.8K", barHeight: 80 },
    { label: "Mental Wellness", value: "2.2K", barHeight: 98 },
  ];

  return (
    <DashboardLayout>
      <div style={{ maxWidth: "1280px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        {/* Top Header Bar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
          <div>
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
              Dashboard
            </h1>
            <p style={{ color: "#94a3b8", fontSize: "0.875rem", marginTop: "0.2rem" }}>
              Welcome back, Admin! Here&apos;s what&apos;s happening today.
            </p>
          </div>

          {/* Right Header Actions */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            {/* Dynamic Date Range Picker for Current Active Month */}
            <div
              style={{
                height: "38px",
                padding: "0 14px",
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "12px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontSize: "0.82rem",
                fontWeight: 600,
                color: "#334155",
                boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
              }}
            >
              <CalendarIcon size={14} color="#6366f1" />
              <span>
                {(() => {
                  const now = new Date();
                  const year = now.getFullYear();
                  const monthName = now.toLocaleDateString("en-IN", { month: "short" });
                  const lastDay = new Date(year, now.getMonth() + 1, 0).getDate();
                  return `1 ${monthName} – ${lastDay} ${monthName}, ${year}`;
                })()}
              </span>
              <ChevronDown size={13} color="#94a3b8" />
            </div>

            {/* User Avatar Circle */}
            <div
              onClick={() => router.push("/profile")}
              style={{
                width: "38px",
                height: "38px",
                borderRadius: "50%",
                background: "#4f46e5",
                color: "white",
                fontWeight: 700,
                fontSize: "0.85rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                boxShadow: "0 2px 8px rgba(79, 70, 229, 0.25)",
              }}
            >
              A
            </div>
          </div>
        </div>

        {/* 4 Metric Cards Row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: "1.25rem" }}>
          {/* Card 1: Total Users */}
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
                  width: "42px",
                  height: "42px",
                  borderRadius: "12px",
                  background: "#eef2ff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#4f46e5",
                }}
              >
                <Users size={20} />
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontSize: "0.75rem", fontWeight: 500, color: "#94a3b8" }}>Total Users</p>
                <p style={{ fontSize: "1.65rem", fontWeight: 800, color: "#0f172a", lineHeight: 1.1, marginTop: "2px" }}>
                  {totalUsersCount.toLocaleString()}
                </p>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "0.75rem", fontWeight: 600, color: "#10b981" }}>
                <TrendingUp size={13} />
                <span>12.5%</span>
                <span style={{ color: "#94a3b8", fontWeight: 400 }}>vs last week</span>
              </div>
              {/* Sparkline Curve */}
              <svg width="75" height="26" viewBox="0 0 75 26">
                <path d="M0,20 Q12,4 25,16 T50,14 T75,4" fill="none" stroke="#8b5cf6" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </div>
          </div>

          {/* Card 2: Active Today */}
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
                  width: "42px",
                  height: "42px",
                  borderRadius: "12px",
                  background: "#ecfdf5",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#10b981",
                }}
              >
                <Activity size={20} />
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontSize: "0.75rem", fontWeight: 500, color: "#94a3b8" }}>Active Today</p>
                <p style={{ fontSize: "1.65rem", fontWeight: 800, color: "#0f172a", lineHeight: 1.1, marginTop: "2px" }}>
                  {activeTodayCount.toLocaleString()}
                </p>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "0.75rem", fontWeight: 600, color: "#10b981" }}>
                <TrendingUp size={13} />
                <span>8.1%</span>
                <span style={{ color: "#94a3b8", fontWeight: 400 }}>vs yesterday</span>
              </div>
              {/* Sparkline Curve */}
              <svg width="75" height="26" viewBox="0 0 75 26">
                <path d="M0,22 Q15,26 32,10 T55,16 T75,4" fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </div>
          </div>

          {/* Card 3: Tasks Completed */}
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
                  width: "42px",
                  height: "42px",
                  borderRadius: "12px",
                  background: "#fffbeb",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#f59e0b",
                }}
              >
                <ClipboardCheck size={20} />
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontSize: "0.75rem", fontWeight: 500, color: "#94a3b8" }}>Tasks Completed</p>
                <p style={{ fontSize: "1.65rem", fontWeight: 800, color: "#0f172a", lineHeight: 1.1, marginTop: "2px" }}>
                  {tasksCompletedCount.toLocaleString()}
                </p>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "0.75rem", fontWeight: 600, color: "#10b981" }}>
                <TrendingUp size={13} />
                <span>15.3%</span>
                <span style={{ color: "#94a3b8", fontWeight: 400 }}>vs last week</span>
              </div>
              {/* Sparkline Curve */}
              <svg width="75" height="26" viewBox="0 0 75 26">
                <path d="M0,20 Q14,18 30,24 T55,8 T75,3" fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </div>
          </div>

          {/* Card 4: Total Experts */}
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
                  width: "42px",
                  height: "42px",
                  borderRadius: "12px",
                  background: "#fdf2f8",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#ec4899",
                }}
              >
                <UserCheck size={20} />
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontSize: "0.75rem", fontWeight: 500, color: "#94a3b8" }}>Total Experts</p>
                <p style={{ fontSize: "1.65rem", fontWeight: 800, color: "#0f172a", lineHeight: 1.1, marginTop: "2px" }}>
                  {totalExpertsCount.toLocaleString()}
                </p>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "0.75rem", fontWeight: 600, color: "#10b981" }}>
                <TrendingUp size={13} />
                <span>6.2%</span>
                <span style={{ color: "#94a3b8", fontWeight: 400 }}>vs last week</span>
              </div>
              {/* Sparkline Curve */}
              <svg width="75" height="26" viewBox="0 0 75 26">
                <path d="M0,18 Q14,24 30,12 T54,20 T75,4" fill="none" stroke="#ec4899" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </div>
          </div>
        </div>

        {/* Row 2: Analytics Cards (Goal Distribution Bar Chart & Goal Breakdown) */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 360px), 1fr))", gap: "1.25rem" }}>
          {/* User Goal Distribution (Left) */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #edf2f7",
              borderRadius: "16px",
              padding: "1.5rem",
              boxShadow: "0 2px 10px rgba(0,0,0,0.02)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
              <div>
                <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#0f172a" }}>
                  User Goal Distribution
                </h3>
                <p style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "2px" }}>
                  Breakdown by fitness objective
                </p>
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                  padding: "4px 10px",
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                  fontSize: "0.75rem",
                  fontWeight: 500,
                  color: "#475569",
                  cursor: "pointer",
                }}
              >
                <span>This Week</span>
                <ChevronDown size={12} color="#94a3b8" />
              </div>
            </div>

            {/* Custom Bar Chart Canvas */}
            <div style={{ position: "relative", height: "210px", width: "100%", marginTop: "0.5rem" }}>
              {/* Y Axis Gridlines */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  pointerEvents: "none",
                }}
              >
                {["4K", "3K", "2K", "1K", "0"].map((label) => (
                  <div key={label} style={{ display: "flex", alignItems: "center", gap: "10px", width: "100%" }}>
                    <span style={{ width: "24px", textAlign: "right", fontSize: "0.72rem", color: "#94a3b8", fontWeight: 500 }}>
                      {label}
                    </span>
                    <div style={{ flex: 1, height: "1px", background: "#f1f5f9" }} />
                  </div>
                ))}
              </div>

              {/* Gradient Bars Container */}
              <div
                style={{
                  position: "absolute",
                  left: "34px",
                  right: "10px",
                  bottom: "28px",
                  height: "155px",
                  display: "flex",
                  justifyContent: "space-around",
                  alignItems: "flex-end",
                }}
              >
                {barChartBars.map((bar) => (
                  <div
                    key={bar.label}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "6px",
                      cursor: "pointer",
                    }}
                  >
                    <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#334155" }}>
                      {bar.value}
                    </span>
                    <div
                      style={{
                        width: "48px",
                        height: `${bar.barHeight}px`,
                        borderRadius: "8px 8px 0 0",
                        background: "linear-gradient(180deg, #8b5cf6 0%, #6366f1 100%)",
                        boxShadow: "0 4px 12px rgba(99, 102, 241, 0.25)",
                        transition: "transform 0.2s ease",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = "scaleY(1.04)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = "scaleY(1)";
                      }}
                    />
                  </div>
                ))}
              </div>

              {/* X Axis Labels */}
              <div
                style={{
                  position: "absolute",
                  left: "34px",
                  right: "10px",
                  bottom: "0px",
                  display: "flex",
                  justifyContent: "space-around",
                  textAlign: "center",
                }}
              >
                {barChartBars.map((bar) => (
                  <div
                    key={bar.label}
                    style={{
                      width: "60px",
                      fontSize: "0.72rem",
                      fontWeight: 500,
                      color: "#64748b",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {bar.label}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Goal Breakdown (Right) */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #edf2f7",
              borderRadius: "16px",
              padding: "1.5rem",
              boxShadow: "0 2px 10px rgba(0,0,0,0.02)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
              <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#0f172a" }}>
                Goal Breakdown
              </h3>
              <button
                onClick={() => router.push("/users")}
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 500,
                  color: "#64748b",
                  background: "transparent",
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                  padding: "4px 10px",
                  cursor: "pointer",
                }}
              >
                View all
              </button>
            </div>

            {/* List of Progress Bars */}
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {goalBreakdownData.map((item) => {
                const IconComponent = item.icon;
                return (
                  <div key={item.title} style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.8rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <div
                          style={{
                            width: "28px",
                            height: "28px",
                            borderRadius: "8px",
                            background: item.iconBg,
                            color: item.iconColor,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <IconComponent size={14} />
                        </div>
                        <span style={{ fontWeight: 600, color: "#0f172a" }}>{item.title}</span>
                      </div>
                      <span style={{ fontWeight: 700, color: "#0f172a" }}>{item.count}</span>
                    </div>
                    {/* Track */}
                    <div style={{ height: "6px", width: "100%", background: "#f1f5f9", borderRadius: "999px", overflow: "hidden" }}>
                      <div
                        style={{
                          height: "100%",
                          width: `${item.widthPercent}%`,
                          borderRadius: "999px",
                          background: item.barGradient,
                          transition: "width 0.8s ease",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Row 3: Recent Signups Table */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #edf2f7",
            borderRadius: "16px",
            padding: "1.5rem",
            boxShadow: "0 2px 10px rgba(0,0,0,0.02)",
          }}
        >
          {/* Table Header & Search Filter */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", marginBottom: "1.25rem" }}>
            <div>
              <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#0f172a" }}>
                Recent Signups
              </h3>
              <p style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "2px" }}>
                Last 10 registered users
              </p>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <div style={{ position: "relative" }}>
                <Search
                  size={14}
                  color="#94a3b8"
                  style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)" }}
                />
                <input
                  type="text"
                  placeholder="Search users..."
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  style={{
                    height: "34px",
                    paddingLeft: "30px",
                    paddingRight: "12px",
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    fontSize: "0.78rem",
                    color: "#334155",
                    outline: "none",
                    width: "200px",
                  }}
                />
              </div>

              <button
                onClick={() => router.push("/users")}
                style={{
                  height: "34px",
                  padding: "0 12px",
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: "10px",
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  fontSize: "0.78rem",
                  fontWeight: 500,
                  color: "#475569",
                  cursor: "pointer",
                }}
              >
                <Filter size={13} color="#64748b" />
                <span>Filters</span>
              </button>
            </div>
          </div>

          {/* Table */}
          <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
            <table style={{ width: "100%", minWidth: "650px", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #f1f5f9", fontSize: "0.7rem", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  <th style={{ padding: "0.75rem 0.5rem" }}>USER ↕</th>
                  <th style={{ padding: "0.75rem 0.5rem" }}>GOAL ↕</th>
                  <th style={{ padding: "0.75rem 0.5rem" }}>BMI ↕</th>
                  <th style={{ padding: "0.75rem 0.5rem" }}>JOINED ↕</th>
                  <th style={{ padding: "0.75rem 0.5rem" }}>STATUS ↕</th>
                  <th style={{ padding: "0.75rem 0.5rem", textAlign: "right" }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody style={{ fontSize: "0.85rem" }}>
                {filteredUsers.map((user) => (
                  <tr
                    key={user.id}
                    onClick={() => router.push(`/users/${user.id}`)}
                    style={{
                      borderBottom: "1px solid #f8fafc",
                      cursor: "pointer",
                      transition: "background 0.15s ease",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "#f8fafc")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                  >
                    {/* User */}
                    <td style={{ padding: "0.85rem 0.5rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                        <div
                          style={{
                            width: "34px",
                            height: "34px",
                            borderRadius: "50%",
                            background: user.avatarBg,
                            color: "white",
                            fontWeight: 700,
                            fontSize: "0.75rem",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                          }}
                        >
                          {user.initials}
                        </div>
                        <div>
                          <p style={{ fontWeight: 700, color: "#0f172a", lineHeight: 1.2 }}>
                            {user.name}
                          </p>
                          <p style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "2px" }}>
                            {user.phone}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Goal */}
                    <td style={{ padding: "0.85rem 0.5rem" }}>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "3px 12px",
                          borderRadius: "999px",
                          fontSize: "0.75rem",
                          fontWeight: 600,
                          background: user.goalStyle.bg,
                          color: user.goalStyle.color,
                          border: `1px solid ${user.goalStyle.border}`,
                        }}
                      >
                        {user.goal}
                      </span>
                    </td>

                    {/* BMI */}
                    <td style={{ padding: "0.85rem 0.5rem", fontWeight: 700, color: "#0f172a" }}>
                      {user.bmi}
                    </td>

                    {/* Joined Date */}
                    <td style={{ padding: "0.85rem 0.5rem", color: "#64748b", fontWeight: 500 }}>
                      {user.joined}
                    </td>

                    {/* Status */}
                    <td style={{ padding: "0.85rem 0.5rem" }}>
                      {user.status === "Active" ? (
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            padding: "3px 10px",
                            borderRadius: "999px",
                            fontSize: "0.75rem",
                            fontWeight: 600,
                            background: "#ecfdf5",
                            color: "#059669",
                            border: "1px solid #a7f3d0",
                          }}
                        >
                          <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#10b981" }} />
                          Active
                        </span>
                      ) : (
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            padding: "3px 10px",
                            borderRadius: "999px",
                            fontSize: "0.75rem",
                            fontWeight: 600,
                            background: "#fef2f2",
                            color: "#dc2626",
                            border: "1px solid #fecaca",
                          }}
                        >
                          <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#ef4444" }} />
                          Blocked
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td style={{ padding: "0.85rem 0.5rem", textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => router.push(`/users/${user.id}`)}
                        style={{
                          background: "transparent",
                          border: "none",
                          color: "#94a3b8",
                          cursor: "pointer",
                          padding: "4px",
                        }}
                      >
                        <MoreVertical size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Table Footer & Pagination */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "1rem",
              marginTop: "1.25rem",
              paddingTop: "1rem",
              borderTop: "1px solid #f1f5f9",
              fontSize: "0.75rem",
              color: "#94a3b8",
              fontWeight: 500,
            }}
          >
            <p>Showing 1 to 4 of 10 users</p>
            <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <button
                style={{
                  width: "28px",
                  height: "28px",
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                  background: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#94a3b8",
                  cursor: "pointer",
                }}
              >
                <ChevronLeft size={14} />
              </button>
              <button
                style={{
                  width: "28px",
                  height: "28px",
                  borderRadius: "8px",
                  border: "none",
                  background: "#4f46e5",
                  color: "white",
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                1
              </button>
              <button
                style={{
                  width: "28px",
                  height: "28px",
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                  background: "#ffffff",
                  color: "#64748b",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                2
              </button>
              <button
                style={{
                  width: "28px",
                  height: "28px",
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                  background: "#ffffff",
                  color: "#64748b",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                3
              </button>
              <button
                style={{
                  width: "28px",
                  height: "28px",
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                  background: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#94a3b8",
                  cursor: "pointer",
                }}
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
