"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/DashboardLayout";
import { db } from "@/lib/firebase";
import { collection, getDocs, doc, updateDoc } from "firebase/firestore";
import { MergedUser, UserDocument, UserProfileDocument, AccountStatus } from "@/types/firestore";
import { getGoalBadgeClass, formatDate } from "@/lib/utils";
import { Search, Filter, ShieldAlert, ShieldCheck, Users, RefreshCw, AlertCircle, Activity } from "lucide-react";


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

  const fetchUsersData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch users and user_profiles concurrently
      const [usersSnap, profilesSnap] = await Promise.all([
        getDocs(collection(db, "users")),
        getDocs(collection(db, "user_profiles")),
      ]);

      // Map profiles by uid (profile doc id matches uid)
      const profileMap = new Map<string, UserProfileDocument>();
      profilesSnap.forEach((docSnap) => {
        const data = docSnap.data() as UserProfileDocument;
        const uidKey = docSnap.id || data.uid;
        if (uidKey) {
          profileMap.set(uidKey, data);
        }
      });

      // Join users with their profile data
      const mergedList: MergedUser[] = [];
      usersSnap.forEach((docSnap) => {
        const u = docSnap.data() as UserDocument;
        const uid = docSnap.id || u.uid;
        const role = u.role || "user";

        // Exclude admin accounts from end-user management list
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

  // Compute unique goals for filter dropdown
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

    // 1. Optimistic UI update
    setUsers((prev) =>
      prev.map((u) => (u.uid === targetUser.uid ? { ...u, accountStatus: nextStatus } : u))
    );

    // 2. Perform Firestore update
    try {
      const userDocRef = doc(db, "users", targetUser.uid);
      await updateDoc(userDocRef, {
        accountStatus: nextStatus,
      });
    } catch (err: unknown) {
      console.error(`Failed to update accountStatus for ${targetUser.uid}:`, err);
      // Revert optimistic update on failure
      setUsers((prev) =>
        prev.map((u) => (u.uid === targetUser.uid ? { ...u, accountStatus: prevStatus } : u))
      );
      alert("Failed to update status in Firestore. The change has been reverted.");
    } finally {
      setUpdatingUid(null);
    }
  };

  const getInitials = (name: string) => {
    if (!name) return "U";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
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
            {loading ? "Loading users..." : `${users.length} registered users · ${filtered.length} shown`}
          </p>
        </div>
        <button
          onClick={fetchUsersData}
          disabled={loading}
          className="btn-ghost"
          style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem" }}
          title="Refresh User Data"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Error Alert */}
      {error && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            background: "rgba(239, 68, 68, 0.1)",
            border: "1px solid rgba(239, 68, 68, 0.3)",
            borderRadius: "12px",
            padding: "1rem",
            marginBottom: "1.5rem",
            color: "#f87171",
            fontSize: "0.875rem",
          }}
        >
          <AlertCircle size={20} color="#f87171" className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filters Bar */}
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
        <div style={{ position: "relative", flex: 1, minWidth: "220px" }}>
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
            placeholder="Search by name, phone or UID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
          <Filter size={14} color="var(--text-muted)" />
          <select
            id="goal-filter"
            className="select-field"
            value={goalFilter}
            onChange={(e) => setGoalFilter(e.target.value)}
          >
            {uniqueGoals.map((g) => (
              <option key={g} value={g}>
                {g === "All" ? "All Goals" : g}
              </option>
            ))}
          </select>
          <select
            id="status-filter"
            className="select-field"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Blocked">Blocked</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="glow-card" style={{ padding: "0" }}>
        <div style={{ overflowX: "auto" }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Phone</th>
                <th>Selected Goal</th>
                <th>BMI</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", color: "var(--text-muted)", padding: "4rem" }}>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.75rem" }}>
                      <div
                        style={{
                          width: "32px",
                          height: "32px",
                          border: "3px solid rgba(99, 102, 241, 0.2)",
                          borderTopColor: "var(--accent-primary)",
                          borderRadius: "50%",
                          animation: "spin 0.8s linear infinite",
                        }}
                      />
                      <p style={{ fontSize: "0.85rem" }}>Fetching real user records from Firestore...</p>
                    </div>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", color: "var(--text-muted)", padding: "3.5rem" }}>
                    {users.length === 0 ? "No users found in database." : "No users match your filters."}
                  </td>
                </tr>
              ) : (
                filtered.map((user) => {
                  const isBlocked = user.accountStatus === "blocked";
                  const isUpdating = updatingUid === user.uid;

                  return (
                    <tr
                      key={user.uid}
                      className="clickable"
                      onClick={() => router.push(`/users/${user.uid}`)}
                    >
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                          <div
                            className="avatar shrink-0"
                            style={{
                              background: "linear-gradient(135deg, #6366f1, #3b82f6)",
                              color: "white",
                              fontWeight: 700,
                              fontSize: "0.8rem",
                            }}
                          >
                            {getInitials(user.displayName)}
                          </div>
                          <div>
                            <p style={{ fontWeight: 600, color: "var(--text-primary)", lineHeight: 1.3 }}>
                              {user.displayName}
                            </p>
                            <p style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
                              UID: {user.uid.slice(0, 10)}...
                            </p>
                          </div>
                        </div>
                      </td>
                      <td style={{ color: "var(--text-secondary)", fontWeight: 500 }}>{user.phone}</td>
                      <td>
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${getGoalBadgeClass(
                            user.selectedGoal
                          )}`}
                        >
                          {user.selectedGoal || "General"}
                        </span>
                      </td>
                      <td>
                        {user.bmi ? (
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
                            {user.bmi.toFixed(1)}
                          </span>
                        ) : (
                          <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>—</span>
                        )}
                      </td>
                      <td>
                        <span className={isBlocked ? "chip-blocked" : "chip-active"}>
                          {isBlocked ? "Blocked" : "Active"}
                        </span>
                      </td>
                      <td style={{ color: "var(--text-secondary)", fontSize: "0.82rem" }}>
                        {user.createdAt ? formatDate(user.createdAt) : "—"}
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/users/${user.uid}`);
                            }}
                            className="btn-ghost"
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "0.35rem",
                              padding: "0.35rem 0.75rem",
                              borderRadius: "8px",
                              fontSize: "0.75rem",
                              fontWeight: 600,
                              background: "rgba(99, 102, 241, 0.08)",
                              color: "var(--accent-primary)",
                              border: "1px solid rgba(99, 102, 241, 0.2)",
                              cursor: "pointer",
                            }}
                          >
                            <Activity size={13} color="var(--accent-primary)" />
                            View Activity
                          </button>
                          <button
                            id={`toggle-${user.uid}`}
                            disabled={isUpdating}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggle(user);
                            }}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "0.4rem",
                              padding: "0.35rem 0.85rem",
                              borderRadius: "8px",
                              fontSize: "0.75rem",
                              fontWeight: 600,
                              border: "1px solid",
                              cursor: isUpdating ? "not-allowed" : "pointer",
                              background: "transparent",
                              opacity: isUpdating ? 0.6 : 1,
                              ...(isBlocked
                                ? {
                                    color: "#4ade80",
                                    borderColor: "rgba(34,197,94,0.3)",
                                  }
                                : {
                                    color: "#f87171",
                                    borderColor: "rgba(239,68,68,0.3)",
                                  }),
                              transition: "all 0.2s",
                            }}
                          >
                            {isUpdating ? (
                              "Updating..."
                            ) : isBlocked ? (
                              <>
                                <ShieldCheck size={13} /> Unblock
                              </>
                            ) : (
                              <>
                                <ShieldAlert size={13} /> Block
                              </>
                            )}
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
      </div>

      {/* Block / Unblock Confirmation Modal */}
      {confirmModal && (
        <div className="modal-overlay">
          <div className="modal-box">
            <div
              style={{
                width: "52px",
                height: "52px",
                borderRadius: "14px",
                background:
                  confirmModal.newStatus === "blocked"
                    ? "rgba(239,68,68,0.15)"
                    : "rgba(34,197,94,0.15)",
                border: `1px solid ${
                  confirmModal.newStatus === "blocked"
                    ? "rgba(239,68,68,0.3)"
                    : "rgba(34,197,94,0.3)"
                }`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: "1rem",
              }}
            >
              {confirmModal.newStatus === "blocked" ? (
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
              {confirmModal.newStatus === "blocked" ? "Block" : "Unblock"} User?
            </h3>
            <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginBottom: "1.5rem" }}>
              Are you sure you want to {confirmModal.newStatus === "blocked" ? "block" : "unblock"}{" "}
              <strong style={{ color: "var(--text-primary)" }}>{confirmModal.user.displayName}</strong> ({confirmModal.user.phone})?
              This will update their access permissions.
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
                    confirmModal.newStatus === "blocked"
                      ? "linear-gradient(135deg, #ef4444, #dc2626)"
                      : "linear-gradient(135deg, #22c55e, #16a34a)",
                  color: "white",
                  boxShadow:
                    confirmModal.newStatus === "blocked"
                      ? "0 4px 15px rgba(239,68,68,0.3)"
                      : "0 4px 15px rgba(34,197,94,0.3)",
                }}
              >
                Confirm {confirmModal.newStatus === "blocked" ? "Block" : "Unblock"}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </DashboardLayout>
  );
}
