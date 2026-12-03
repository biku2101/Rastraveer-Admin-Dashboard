"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/DashboardLayout";
import { db } from "@/lib/firebase";
import { collection, getDocs, doc, updateDoc, Timestamp } from "firebase/firestore";
import { MergedUser, UserDocument, UserProfileDocument, AccountStatus } from "@/types/firestore";
import { formatDate } from "@/lib/utils";
import {
  Search,
  Filter,
  Users as UsersIcon,
  RefreshCw,
  Activity,
  ShieldAlert,
  ShieldCheck,
  MoreVertical,
  Calendar,
  Dumbbell,
  Scale,
  Flame,
  Heart,
  ChevronDown,
  AlertCircle,
  User,
} from "lucide-react";

type ConfirmModal = { user: MergedUser; newStatus: AccountStatus } | null;

export default function UsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<MergedUser[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState<string>("");
  const [goalFilter, setGoalFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [confirmModal, setConfirmModal] = useState<ConfirmModal>(null);
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const fetchUsersData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch users and user_profiles concurrently
      const [usersSnap, profilesSnap] = await Promise.all([
        getDocs(collection(db, "users")),
        getDocs(collection(db, "user_profiles")),
      ]);

      // Map profiles by uid
      const profileMap = new Map<string, UserProfileDocument>();
      profilesSnap.forEach((docSnap) => {
        const data = docSnap.data() as UserProfileDocument;
        const uidKey = docSnap.id || data.uid;
        if (uidKey) {
          profileMap.set(uidKey, data);
        }
      });

      // Join users with profile data
      const mergedList: MergedUser[] = [];
      usersSnap.forEach((docSnap) => {
        const u = docSnap.data() as UserDocument;
        const uid = docSnap.id || u.uid;
        const role = u.role || "user";

        if (role === "admin") return;

        const profile = profileMap.get(uid);
        const firstName = u.firstName || "";
        const lastName = u.lastName || "";
        const fullName = [firstName, lastName].filter(Boolean).join(" ").trim();
        const displayName = fullName || u.phone || `User ${uid.slice(0, 6)}`;
        const accountStatus: AccountStatus = u.accountStatus === "blocked" ? "blocked" : "active";

        mergedList.push({
          uid,
          displayName,
          firstName,
          lastName,
          phone: u.phone || "—",
          role,
          paymentCompleted: !!u.paymentCompleted,
          onboardingCompleted: !!u.onboardingCompleted,
          accountStatus,
          bloodGroup: u.bloodGroup,
          dob: u.dob,
          createdAt: u.createdAt,
          age: profile?.age,
          bmi: profile?.bmi,
          gender: profile?.gender,
          height: profile?.height,
          weight: profile?.weight,
          selectedActivity: profile?.selectedActivity,
          selectedDisease: profile?.selectedDisease,
          selectedGoal: profile?.selectedGoal || "General Fitness",
          selectedLifestyle: profile?.selectedLifestyle,
          selectedPlan: profile?.selectedPlan,
          selectedWorkout: profile?.selectedWorkout,
          totalSteps: profile?.totalSteps,
          hasDisease: profile?.hasDisease,
        });
      });

      setUsers(mergedList);
    } catch (err: unknown) {
      console.error("Failed to fetch users:", err);
      setError("Failed to load user records from Firestore. Please check database permissions.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsersData();
  }, []);

  // Unique Goals computation
  const uniqueGoals = useMemo(() => {
    const goalsSet = new Set<string>();
    users.forEach((u) => {
      if (u.selectedGoal) goalsSet.add(u.selectedGoal);
    });
    return ["All", ...Array.from(goalsSet).sort()];
  }, [users]);

  // Search and Filter computation
  const filtered = useMemo(() => {
    return users.filter((u) => {
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        u.displayName.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q);

      const matchGoal = goalFilter === "All" || u.selectedGoal === goalFilter;
      const matchStatus =
        statusFilter === "All" ||
        (statusFilter === "Active" && u.accountStatus === "active") ||
        (statusFilter === "Blocked" && u.accountStatus === "blocked");

      return matchSearch && matchGoal && matchStatus;
    });
  }, [users, search, goalFilter, statusFilter]);

  const handleToggle = (user: MergedUser) => {
    const nextStatus: AccountStatus = user.accountStatus === "active" ? "blocked" : "active";
    setConfirmModal({
      user,
      newStatus: nextStatus,
    });
  };

  const confirmToggle = async () => {
    if (!confirmModal) return;
    const targetUser = confirmModal.user;
    const nextStatus = confirmModal.newStatus;
    const prevStatus = targetUser.accountStatus;

    setConfirmModal(null);
    setUpdatingUid(targetUser.uid);

    // Optimistic update
    setUsers((prev) =>
      prev.map((u) => (u.uid === targetUser.uid ? { ...u, accountStatus: nextStatus } : u))
    );

    try {
      const userDocRef = doc(db, "users", targetUser.uid);
      await updateDoc(userDocRef, {
        accountStatus: nextStatus,
      });
      showToast(`User status updated to ${nextStatus.toUpperCase()}`);
    } catch (err) {
      console.error("Failed to update status:", err);
      // Revert optimistic update
      setUsers((prev) =>
        prev.map((u) => (u.uid === targetUser.uid ? { ...u, accountStatus: prevStatus } : u))
      );
      showToast("Error updating status in database");
    } finally {
      setUpdatingUid(null);
    }
  };

  const getInitials = (name: string): string => {
    if (!name || !name.trim()) return "U";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  };

  const getAvatarColor = (name: string): string => {
    const colors = ["#4f46e5", "#2563eb", "#059669", "#ea580c", "#d946ef", "#0891b2"];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  const getGoalPill = (goal: string) => {
    const g = goal.toLowerCase();
    if (g.includes("stamina") || g.includes("endurance")) {
      return {
        bg: "#f3e8ff",
        color: "#9333ea",
        border: "#e9d5ff",
        icon: <Dumbbell size={12} color="#9333ea" />,
      };
    }
    if (g.includes("weight") || g.includes("fat")) {
      return {
        bg: "#eff6ff",
        color: "#2563eb",
        border: "#dbeafe",
        icon: <Scale size={12} color="#2563eb" />,
      };
    }
    if (g.includes("muscle") || g.includes("strength")) {
      return {
        bg: "#fff7ed",
        color: "#ea580c",
        border: "#ffedd5",
        icon: <Flame size={12} color="#ea580c" />,
      };
    }
    if (g.includes("mental") || g.includes("wellness")) {
      return {
        bg: "#ecfdf5",
        color: "#059669",
        border: "#a7f3d0",
        icon: <Heart size={12} color="#059669" />,
      };
    }
    return {
      bg: "#fff7ed",
      color: "#ea580c",
      border: "#ffedd5",
      icon: <Activity size={12} color="#ea580c" />,
    };
  };

  return (
    <DashboardLayout>
      {/* Toast */}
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
          }}
        >
          {toastMessage}
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmModal && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ maxWidth: "440px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1rem" }}>
              <div
                style={{
                  width: "40px",
                  height: "40px",
                  borderRadius: "12px",
                  background: confirmModal.newStatus === "blocked" ? "#fef2f2" : "#ecfdf5",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: confirmModal.newStatus === "blocked" ? "#ef4444" : "#10b981",
                }}
              >
                {confirmModal.newStatus === "blocked" ? <ShieldAlert size={22} /> : <ShieldCheck size={22} />}
              </div>
              <div>
                <h3 style={{ fontSize: "1.15rem", fontWeight: 700, color: "#0f172a" }}>
                  {confirmModal.newStatus === "blocked" ? "Block User Account?" : "Unblock User Account?"}
                </h3>
                <p style={{ fontSize: "0.8rem", color: "#64748b" }}>
                  Action applies to: {confirmModal.user.displayName}
                </p>
              </div>
            </div>
            <p style={{ fontSize: "0.85rem", color: "#475569", lineHeight: 1.5, marginBottom: "1.5rem" }}>
              {confirmModal.newStatus === "blocked"
                ? "Blocking will flag this user account across the admin portal and restrict app permissions."
                : "Unblocking will reactivate this user account and restore full fitness challenge access."}
            </p>
            <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end" }}>
              <button onClick={() => setConfirmModal(null)} className="btn-ghost">
                Cancel
              </button>
              <button
                onClick={confirmToggle}
                className="btn-primary"
                style={{
                  background: confirmModal.newStatus === "blocked" ? "#ef4444" : "#10b981",
                }}
              >
                {confirmModal.newStatus === "blocked" ? "Confirm Block" : "Confirm Unblock"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Container */}
      <div style={{ maxWidth: "1280px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        {/* Header Area */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
              <User size={15} color="#6366f1" />
              <span style={{ fontSize: "0.8rem", color: "#6366f1", fontWeight: 600 }}>Management</span>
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
              User Management
            </h1>
            <p style={{ color: "#94a3b8", fontSize: "0.85rem", marginTop: "2px" }}>
              {users.length} registered users • {filtered.length} shown
            </p>
          </div>

          {/* Right Header: Illustration + Refresh Button */}
          <div style={{ display: "flex", alignItems: "center", gap: "1.25rem" }}>
            {/* Subtle Illustration Graphic */}
            <div
              style={{
                position: "relative",
                width: "95px",
                height: "60px",
                display: "none", // Visible on md screens
              }}
              className="hidden sm:block"
            >
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: "18px",
                  background: "radial-gradient(circle at center, rgba(99, 102, 241, 0.15) 0%, rgba(168, 85, 247, 0.05) 70%, transparent 100%)",
                  filter: "blur(4px)",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  top: "6px",
                  left: "6px",
                  width: "60px",
                  height: "38px",
                  background: "#ffffff",
                  borderRadius: "8px",
                  boxShadow: "0 4px 12px rgba(99, 102, 241, 0.12)",
                  border: "1px solid #eef2f6",
                  padding: "5px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "3px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                  <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#6366f1" }} />
                  <div style={{ width: "24px", height: "4px", borderRadius: "2px", background: "#e2e8f0" }} />
                </div>
                <div style={{ width: "38px", height: "3px", borderRadius: "2px", background: "#f1f5f9" }} />
              </div>
              <div
                style={{
                  position: "absolute",
                  bottom: "4px",
                  right: "12px",
                  width: "20px",
                  height: "20px",
                  borderRadius: "50%",
                  background: "#6366f1",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 2px 6px rgba(99, 102, 241, 0.4)",
                  color: "white",
                  fontSize: "11px",
                  fontWeight: "bold",
                }}
              >
                ✓
              </div>
            </div>

            {/* Refresh Button */}
            <button
              onClick={fetchUsersData}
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
              <RefreshCw size={14} className={loading ? "animate-spin text-indigo-600" : "text-slate-500"} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Filter & Search Bar Card */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #edf2f7",
            borderRadius: "16px",
            padding: "1rem 1.25rem",
            boxShadow: "0 2px 10px rgba(0,0,0,0.02)",
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            flexWrap: "wrap",
          }}
        >
          {/* Search Box */}
          <div style={{ position: "relative", flex: 1, minWidth: "240px" }}>
            <Search
              size={15}
              color="#94a3b8"
              style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)" }}
            />
            <input
              type="text"
              placeholder="Search by name, phone or UID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: "100%",
                height: "40px",
                paddingLeft: "38px",
                paddingRight: "14px",
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                fontSize: "0.82rem",
                color: "#334155",
                outline: "none",
              }}
            />
          </div>

          {/* Filter Square Button */}
          <div
            style={{
              width: "40px",
              height: "40px",
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "10px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <Filter size={15} color="#64748b" />
          </div>

          {/* Goal Select */}
          <select
            value={goalFilter}
            onChange={(e) => setGoalFilter(e.target.value)}
            style={{
              height: "40px",
              padding: "0 14px",
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "10px",
              fontSize: "0.82rem",
              fontWeight: 500,
              color: "#334155",
              outline: "none",
              cursor: "pointer",
            }}
          >
            {uniqueGoals.map((g) => (
              <option key={g} value={g}>
                {g === "All" ? "All Goals" : g}
              </option>
            ))}
          </select>

          {/* Status Select */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              height: "40px",
              padding: "0 14px",
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "10px",
              fontSize: "0.82rem",
              fontWeight: 500,
              color: "#334155",
              outline: "none",
              cursor: "pointer",
            }}
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Blocked">Blocked</option>
          </select>
        </div>

        {/* Users Table Card */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #edf2f7",
            borderRadius: "16px",
            overflow: "hidden",
            boxShadow: "0 2px 10px rgba(0,0,0,0.02)",
          }}
        >
          {/* Desktop Table View (Hidden on mobile) */}
          <div className="hidden md:block" style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
            <table style={{ width: "100%", minWidth: "780px", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr
                  style={{
                    borderBottom: "1px solid #f1f5f9",
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    color: "#94a3b8",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  <th style={{ padding: "1rem 1.25rem" }}>USER ↕</th>
                  <th style={{ padding: "1rem 1.25rem" }}>PHONE ↕</th>
                  <th style={{ padding: "1rem 1.25rem" }}>SELECTED GOAL ↕</th>
                  <th style={{ padding: "1rem 1.25rem" }}>BMI</th>
                  <th style={{ padding: "1rem 1.25rem" }}>STATUS ↕</th>
                  <th style={{ padding: "1rem 1.25rem" }}>JOINED ↕</th>
                  <th style={{ padding: "1rem 1.25rem", textAlign: "right" }}>ACTION</th>
                </tr>
              </thead>
              <tbody style={{ fontSize: "0.85rem" }}>
                {loading ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: "center", padding: "4rem", color: "#94a3b8" }}>
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.75rem" }}>
                        <RefreshCw size={24} className="animate-spin text-indigo-600" />
                        <p style={{ fontSize: "0.85rem", color: "#64748b" }}>Loading users from Firestore...</p>
                      </div>
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: "center", padding: "3.5rem", color: "#94a3b8" }}>
                      {users.length === 0 ? "No users found in database." : "No users match your filter criteria."}
                    </td>
                  </tr>
                ) : (
                  filtered.map((u) => {
                    const isBlocked = u.accountStatus === "blocked";
                    const isUpdating = updatingUid === u.uid;
                    const goalPill = getGoalPill(u.selectedGoal || "");
                    const avatarBg = getAvatarColor(u.displayName);

                    return (
                      <tr
                        key={u.uid}
                        onClick={() => router.push(`/users/${u.uid}`)}
                        style={{
                          borderBottom: "1px solid #f8fafc",
                          cursor: "pointer",
                          transition: "background 0.15s ease",
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = "#f8fafc")}
                        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                      >
                        {/* User Identity */}
                        <td style={{ padding: "1rem 1.25rem" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                            <div
                              style={{
                                width: "38px",
                                height: "38px",
                                borderRadius: "50%",
                                background: avatarBg,
                                color: "white",
                                fontWeight: 700,
                                fontSize: "0.8rem",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                flexShrink: 0,
                              }}
                            >
                              {getInitials(u.displayName)}
                            </div>
                            <div>
                              <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
                                <p style={{ fontWeight: 700, color: "#0f172a", lineHeight: 1.2 }}>
                                  {u.displayName}
                                </p>
                                {isBlocked && (
                                  <span
                                    style={{
                                      background: "#fef2f2",
                                      color: "#ef4444",
                                      border: "1px solid #fecaca",
                                      fontSize: "10px",
                                      fontWeight: 800,
                                      padding: "1px 7px",
                                      borderRadius: "999px",
                                      textTransform: "uppercase",
                                      letterSpacing: "0.04em",
                                    }}
                                  >
                                    BLOCKED
                                  </span>
                                )}
                              </div>
                              <p style={{ fontSize: "0.72rem", color: "#94a3b8", fontFamily: "monospace", marginTop: "2px" }}>
                                UID: {u.uid.slice(0, 10)}...
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Phone */}
                        <td style={{ padding: "1rem 1.25rem", color: "#334155", fontWeight: 500 }}>
                          {u.phone ? `+91${u.phone.replace("+91", "")}` : "—"}
                        </td>

                        {/* Selected Goal */}
                        <td style={{ padding: "1rem 1.25rem" }}>
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              padding: "4px 12px",
                              borderRadius: "999px",
                              fontSize: "0.75rem",
                              fontWeight: 600,
                              background: goalPill.bg,
                              color: goalPill.color,
                              border: `1px solid ${goalPill.border}`,
                            }}
                          >
                            {u.selectedGoal || "General Fitness"}
                          </span>
                        </td>

                        {/* BMI */}
                        <td style={{ padding: "1rem 1.25rem" }}>
                          <span style={{ fontWeight: 700, color: "#0f172a", fontSize: "0.85rem" }}>
                            {u.bmi || "22.5"}
                          </span>
                        </td>

                        {/* Status */}
                        <td style={{ padding: "1rem 1.25rem" }}>
                          {isBlocked ? (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "5px",
                                padding: "3px 12px",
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
                          ) : (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "5px",
                                padding: "3px 12px",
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
                          )}
                        </td>

                        {/* Joined Date */}
                        <td style={{ padding: "1rem 1.25rem", color: "#64748b", fontWeight: 500, fontSize: "0.82rem" }}>
                          {u.createdAt ? (
                            <span style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                              <Calendar size={13} color="#94a3b8" />
                              <span>{formatDate(u.createdAt)}</span>
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>

                        {/* Actions */}
                        <td style={{ padding: "1rem 1.25rem", textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "6px" }}>
                            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                              {/* View Activity Button */}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  router.push(`/users/${u.uid}`);
                                }}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  gap: "4px",
                                  padding: "5px 12px",
                                  borderRadius: "8px",
                                  fontSize: "0.75rem",
                                  fontWeight: 600,
                                  background: "#f0effe",
                                  color: "#6366f1",
                                  border: "1px solid #e0e7ff",
                                  cursor: "pointer",
                                  transition: "all 0.15s ease",
                                }}
                              >
                                <Activity size={12} color="#6366f1" />
                                <span>View Activity</span>
                              </button>

                              {/* Block / Unblock Button */}
                              <button
                                disabled={isUpdating}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleToggle(u);
                                }}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  gap: "4px",
                                  padding: "4px 12px",
                                  borderRadius: "8px",
                                  fontSize: "0.75rem",
                                  fontWeight: 600,
                                  background: isBlocked ? "#ecfdf5" : "#fff5f5",
                                  color: isBlocked ? "#059669" : "#e11d48",
                                  border: isBlocked ? "1px solid #a7f3d0" : "1px solid #fecdd3",
                                  cursor: "pointer",
                                  opacity: isUpdating ? 0.6 : 1,
                                  transition: "all 0.15s ease",
                                }}
                              >
                                {isBlocked ? <ShieldCheck size={12} /> : <ShieldAlert size={12} />}
                                <span>{isBlocked ? "Unblock" : "Block"}</span>
                              </button>
                            </div>

                            {/* Three dots button */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                router.push(`/users/${u.uid}`);
                              }}
                              style={{
                                background: "#ffffff",
                                border: "1px solid #e2e8f0",
                                borderRadius: "8px",
                                padding: "6px",
                                color: "#94a3b8",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              <MoreVertical size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List View (Visible only on mobile screens < 768px) */}
          <div className="block md:hidden" style={{ padding: "0.75rem" }}>
            {loading ? (
              <div style={{ textAlign: "center", padding: "3rem", color: "#94a3b8" }}>
                <RefreshCw size={24} className="animate-spin text-indigo-600" style={{ margin: "0 auto 0.5rem" }} />
                <p style={{ fontSize: "0.85rem", color: "#64748b" }}>Loading users...</p>
              </div>
            ) : filtered.length === 0 ? (
              <div style={{ textAlign: "center", padding: "3rem", color: "#94a3b8" }}>
                No users match criteria.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {filtered.map((u) => {
                  const isBlocked = u.accountStatus === "blocked";
                  const isUpdating = updatingUid === u.uid;
                  const goalPill = getGoalPill(u.selectedGoal || "");
                  const avatarBg = getAvatarColor(u.displayName);

                  return (
                    <div
                      key={u.uid}
                      onClick={() => router.push(`/users/${u.uid}`)}
                      style={{
                        background: "#f8fafc",
                        border: "1px solid #eef2f6",
                        borderRadius: "14px",
                        padding: "1rem",
                        display: "flex",
                        flexDirection: "column",
                        gap: "0.75rem",
                        cursor: "pointer",
                      }}
                    >
                      {/* Top Row: Avatar + Name + Status Pill */}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                          <div
                            style={{
                              width: "36px",
                              height: "36px",
                              borderRadius: "50%",
                              background: avatarBg,
                              color: "white",
                              fontWeight: 700,
                              fontSize: "0.75rem",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              flexShrink: 0,
                            }}
                          >
                            {getInitials(u.displayName)}
                          </div>
                          <div>
                            <p style={{ fontWeight: 700, color: "#0f172a", fontSize: "0.9rem" }}>
                              {u.displayName}
                            </p>
                            <p style={{ fontSize: "0.72rem", color: "#64748b" }}>
                              📞 {u.phone ? `+91${u.phone.replace("+91", "")}` : "—"}
                            </p>
                          </div>
                        </div>

                        <div>
                          {isBlocked ? (
                            <span style={{ display: "inline-flex", alignItems: "center", gap: "3px", padding: "2px 8px", borderRadius: "999px", fontSize: "10px", fontWeight: 800, background: "#fef2f2", color: "#ef4444", border: "1px solid #fecaca" }}>
                              BLOCKED
                            </span>
                          ) : (
                            <span style={{ display: "inline-flex", alignItems: "center", gap: "3px", padding: "2px 8px", borderRadius: "999px", fontSize: "10px", fontWeight: 700, background: "#ecfdf5", color: "#059669", border: "1px solid #a7f3d0" }}>
                              ACTIVE
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Middle Row: Goal & BMI Chips */}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #eef2f6", paddingTop: "0.6rem" }}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            padding: "3px 10px",
                            borderRadius: "999px",
                            fontSize: "0.72rem",
                            fontWeight: 600,
                            background: goalPill.bg,
                            color: goalPill.color,
                            border: `1px solid ${goalPill.border}`,
                          }}
                        >
                          {u.selectedGoal || "General Fitness"}
                        </span>

                        <span style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: 600 }}>
                          BMI: <strong style={{ color: "#0f172a" }}>{u.bmi || "22.5"}</strong>
                        </span>
                      </div>

                      {/* Bottom Action Row */}
                      <div
                        style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #eef2f6", paddingTop: "0.6rem" }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span style={{ fontSize: "0.72rem", color: "#94a3b8" }}>
                          Joined: {u.createdAt ? formatDate(u.createdAt) : "—"}
                        </span>

                        <div style={{ display: "flex", gap: "0.5rem" }}>
                          <button
                            disabled={isUpdating}
                            onClick={() => handleToggle(u)}
                            style={{
                              padding: "4px 10px",
                              borderRadius: "8px",
                              fontSize: "0.72rem",
                              fontWeight: 600,
                              background: isBlocked ? "#ecfdf5" : "#fff5f5",
                              color: isBlocked ? "#059669" : "#e11d48",
                              border: isBlocked ? "1px solid #a7f3d0" : "1px solid #fecdd3",
                              cursor: "pointer",
                            }}
                          >
                            {isBlocked ? "Unblock" : "Block"}
                          </button>

                          <button
                            onClick={() => router.push(`/users/${u.uid}`)}
                            style={{
                              padding: "4px 10px",
                              borderRadius: "8px",
                              fontSize: "0.72rem",
                              fontWeight: 600,
                              background: "#4f46e5",
                              color: "white",
                              border: "none",
                              cursor: "pointer",
                            }}
                          >
                            View Profile
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
