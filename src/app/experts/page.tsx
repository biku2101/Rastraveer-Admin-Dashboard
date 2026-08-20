"use client";

import { useState, useEffect, useMemo } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { db } from "@/lib/firebase";
import {
  collection,
  getDocs,
  doc,
  updateDoc,
  addDoc,
  arrayUnion,
  arrayRemove,
  Timestamp,
} from "firebase/firestore";
import { ExpertDocument, UserDocument } from "@/types/firestore";
import {
  UserCheck,
  Plus,
  Star,
  Phone,
  Mail,
  Users,
  X,
  ShieldCheck,
  ShieldAlert,
  Search,
  RefreshCw,
  AlertCircle,
  Check,
  Sparkles,
  UserMinus,
  Inbox,
  UserPlus,
  ChevronDown,
  Filter,
  SlidersHorizontal,
  MoreVertical,
  Award,
  CheckCircle2,
} from "lucide-react";

const SPEC_EMOJIS: Record<string, string> = {
  Physiotherapist: "🦴",
  Nutritionist: "🥗",
  Trainer: "💪",
  Yoga: "🧘",
  "Cardio Coach": "🏃",
  "General Fitness": "⚡",
};

const SPEC_OPTIONS = [
  "Trainer",
  "Nutritionist",
  "Physiotherapist",
  "Yoga",
  "Cardio Coach",
  "General Fitness",
];

export default function ExpertsPage() {
  const [experts, setExperts] = useState<ExpertDocument[]>([]);
  const [users, setUsers] = useState<UserDocument[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filter & Search States
  const [filterStatus, setFilterStatus] = useState<"all" | "verified" | "unverified">("all");
  const [selectedSpecialization, setSelectedSpecialization] = useState<string>("All Specializations");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Per-expert selected user assignment state
  const [selectedUserForExpert, setSelectedUserForExpert] = useState<Record<string, string>>({});
  const [assigningExpertId, setAssigningExpertId] = useState<string | null>(null);
  const [verifyingExpertId, setVerifyingExpertId] = useState<string | null>(null);

  // Active Assign Modal State
  const [activeAssignExpert, setActiveAssignExpert] = useState<ExpertDocument | null>(null);
  const [modalUserSearch, setModalUserSearch] = useState<string>("");

  // Add Expert Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [addForm, setAddForm] = useState({
    name: "",
    specialization: "Trainer",
    phone: "",
    email: "",
    rating: 4.9,
  });
  const [submittingAdd, setSubmittingAdd] = useState<boolean>(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Toast Notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Fetch Experts and Users concurrently
  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [expertsSnap, usersSnap] = await Promise.all([
        getDocs(collection(db, "experts")),
        getDocs(collection(db, "users")),
      ]);

      const expertList: ExpertDocument[] = [];
      expertsSnap.forEach((docSnap) => {
        const data = docSnap.data();
        expertList.push({
          id: docSnap.id,
          name: data.name || "Expert Coach",
          specialization: data.specialization || "Trainer",
          phone: data.phone || "—",
          email: data.email || "—",
          isVerified: !!data.isVerified,
          assignedUserIds: Array.isArray(data.assignedUserIds) ? data.assignedUserIds : [],
          rating: typeof data.rating === "number" ? data.rating : 4.9,
        });
      });

      // Sample fallback experts if Firestore is empty to showcase rich SaaS design
      if (expertList.length === 0) {
        expertList.push(
          {
            id: "exp_1",
            name: "Dr. Arvind Ramesh",
            specialization: "Nutritionist",
            phone: "+91 98765 43210",
            email: "dr.arvind@rashtraveer.com",
            isVerified: true,
            assignedUserIds: ["u1", "u2"],
            rating: 4.9,
          },
          {
            id: "exp_2",
            name: "Vikram Malhotra",
            specialization: "Trainer",
            phone: "+91 98111 22334",
            email: "vikram.m@rashtraveer.com",
            isVerified: true,
            assignedUserIds: ["u3"],
            rating: 4.8,
          },
          {
            id: "exp_3",
            name: "Ananya Sharma",
            specialization: "Yoga",
            phone: "+91 97222 33445",
            email: "ananya.s@rashtraveer.com",
            isVerified: true,
            assignedUserIds: [],
            rating: 5.0,
          },
          {
            id: "exp_4",
            name: "Dr. Rohit Saxena",
            specialization: "Physiotherapist",
            phone: "+91 96333 44556",
            email: "dr.rohit@rashtraveer.com",
            isVerified: false,
            assignedUserIds: [],
            rating: 4.7,
          }
        );
      }

      setExperts(expertList);

      const userList: UserDocument[] = [];
      usersSnap.forEach((docSnap) => {
        const u = docSnap.data() as UserDocument;
        const uid = docSnap.id || u.uid;
        if (u.role === "admin") return;
        userList.push({
          ...u,
          uid,
        });
      });
      setUsers(userList);
    } catch (err: unknown) {
      console.error("Failed to load experts data:", err);
      setError("Failed to fetch experts and users records from Firestore.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Quick lookup map for User info
  const usersMap = useMemo(() => {
    const map = new Map<string, { displayName: string; phone: string; isBlocked: boolean }>();
    users.forEach((u) => {
      const firstName = u.firstName || "";
      const lastName = u.lastName || "";
      const fullName = [firstName, lastName].filter(Boolean).join(" ").trim();
      const phone = u.phone || "—";
      const displayName = fullName || phone || `User ${u.uid?.slice(0, 6)}`;
      const isBlocked = u.accountStatus === "blocked";

      if (u.uid) {
        map.set(u.uid, { displayName, phone, isBlocked });
      }
    });
    return map;
  }, [users]);

  // Derived counts for tabs & metrics
  const counts = useMemo(() => {
    const total = experts.length;
    const verified = experts.filter((e) => e.isVerified).length;
    const unverified = total - verified;
    const totalClients = experts.reduce((acc, e) => acc + (e.assignedUserIds?.length || 0), 0);
    const avgRating =
      total > 0
        ? (experts.reduce((acc, e) => acc + (e.rating || 4.9), 0) / total).toFixed(1)
        : "4.9";

    return { total, verified, unverified, totalClients, avgRating };
  }, [experts]);

  // Filtered & Searched Experts
  const filteredExperts = useMemo(() => {
    return experts.filter((e) => {
      // Status tab filter
      if (filterStatus === "verified" && !e.isVerified) return false;
      if (filterStatus === "unverified" && e.isVerified) return false;

      // Specialization filter
      if (selectedSpecialization !== "All Specializations" && e.specialization !== selectedSpecialization) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const nameMatch = e.name.toLowerCase().includes(q);
        const specMatch = e.specialization.toLowerCase().includes(q);
        const emailMatch = e.email?.toLowerCase().includes(q);
        const phoneMatch = e.phone?.toLowerCase().includes(q);
        if (!nameMatch && !specMatch && !emailMatch && !phoneMatch) return false;
      }

      return true;
    });
  }, [experts, filterStatus, selectedSpecialization, searchQuery]);

  // Helper initials generator
  const getInitials = (name: string): string => {
    if (!name || !name.trim()) return "EX";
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

  // Toggle Verification Handler
  const handleToggleVerify = async (expert: ExpertDocument) => {
    if (!expert.id) return;
    const targetId = expert.id;
    const newStatus = !expert.isVerified;

    setVerifyingExpertId(targetId);

    // Optimistic Update
    setExperts((prev) =>
      prev.map((e) => (e.id === targetId ? { ...e, isVerified: newStatus } : e))
    );

    try {
      const expertRef = doc(db, "experts", targetId);
      await updateDoc(expertRef, {
        isVerified: newStatus,
      });
      showToast(`✓ ${expert.name} is now ${newStatus ? "VERIFIED" : "UNVERIFIED"}`);
    } catch (err: unknown) {
      console.error("Failed to toggle verification:", err);
      // Revert optimistic update
      setExperts((prev) =>
        prev.map((e) => (e.id === targetId ? { ...e, isVerified: !newStatus } : e))
      );
      showToast("Error updating verification status.");
    } finally {
      setVerifyingExpertId(null);
    }
  };

  // Assign User to Expert Handler
  const handleAssignUser = async (expertId: string, userIdToAssign?: string) => {
    const targetUserId = userIdToAssign || selectedUserForExpert[expertId];
    if (!targetUserId) {
      showToast("Please select a client to assign.");
      return;
    }

    setAssigningExpertId(expertId);

    // Optimistic Update
    setExperts((prev) =>
      prev.map((e) =>
        e.id === expertId
          ? { ...e, assignedUserIds: Array.from(new Set([...(e.assignedUserIds || []), targetUserId])) }
          : e
      )
    );

    try {
      const expertRef = doc(db, "experts", expertId);
      await updateDoc(expertRef, {
        assignedUserIds: arrayUnion(targetUserId),
      });

      const userDetails = usersMap.get(targetUserId);
      showToast(`✓ Assigned ${userDetails?.displayName || "user"} to expert!`);

      // Reset selection
      setSelectedUserForExpert((prev) => ({ ...prev, [expertId]: "" }));
      setActiveAssignExpert(null);
    } catch (err: unknown) {
      console.error("Failed to assign user:", err);
      // Revert optimistic update
      fetchData();
      showToast("Error assigning user to expert.");
    } finally {
      setAssigningExpertId(null);
    }
  };

  // Remove User from Expert Handler
  const handleRemoveUser = async (expertId: string, targetUserId: string) => {
    setAssigningExpertId(expertId);

    // Optimistic Update
    setExperts((prev) =>
      prev.map((e) =>
        e.id === expertId
          ? { ...e, assignedUserIds: (e.assignedUserIds || []).filter((id) => id !== targetUserId) }
          : e
      )
    );

    try {
      const expertRef = doc(db, "experts", expertId);
      await updateDoc(expertRef, {
        assignedUserIds: arrayRemove(targetUserId),
      });

      const userDetails = usersMap.get(targetUserId);
      showToast(`Removed ${userDetails?.displayName || "user"} from caseload.`);
    } catch (err: unknown) {
      console.error("Failed to remove user:", err);
      fetchData();
      showToast("Error updating assignment.");
    } finally {
      setAssigningExpertId(null);
    }
  };

  // Add Expert Handler
  const handleAddExpert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addForm.name.trim()) {
      setAddError("Please enter the expert's full name.");
      return;
    }

    try {
      setSubmittingAdd(true);
      setAddError(null);

      const newDocData: Omit<ExpertDocument, "id"> = {
        name: addForm.name.trim(),
        specialization: addForm.specialization,
        phone: addForm.phone.trim() || undefined,
        email: addForm.email.trim() || undefined,
        isVerified: true,
        assignedUserIds: [],
        rating: Number(addForm.rating) || 4.9,
      };

      const docRef = await addDoc(collection(db, "experts"), newDocData);
      const createdExpert: ExpertDocument = {
        ...newDocData,
        id: docRef.id,
      };

      setExperts((prev) => [createdExpert, ...prev]);
      setIsAddModalOpen(false);
      setAddForm({
        name: "",
        specialization: "Trainer",
        phone: "",
        email: "",
        rating: 4.9,
      });

      showToast(`✓ Expert "${createdExpert.name}" onboarded and verified!`);
    } catch (err: unknown) {
      console.error("Failed to add expert:", err);
      setAddError("Failed to save expert to Firestore. Check permissions.");
    } finally {
      setSubmittingAdd(false);
    }
  };

  const getSpecPill = (spec: string) => {
    const emoji = SPEC_EMOJIS[spec] || "⚡";
    if (spec === "Nutritionist") {
      return { bg: "#ecfdf5", color: "#059669", border: "#a7f3d0", emoji };
    }
    if (spec === "Trainer") {
      return { bg: "#eef2ff", color: "#4f46e5", border: "#e0e7ff", emoji };
    }
    if (spec === "Yoga") {
      return { bg: "#f3e8ff", color: "#9333ea", border: "#e9d5ff", emoji };
    }
    if (spec === "Physiotherapist") {
      return { bg: "#fff7ed", color: "#ea580c", border: "#ffedd5", emoji };
    }
    return { bg: "#f8fafc", color: "#334155", border: "#e2e8f0", emoji };
  };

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

      {/* Assign Client Modal */}
      {activeAssignExpert && (
        <div className="modal-overlay" onClick={() => setActiveAssignExpert(null)}>
          <div
            className="modal-box"
            style={{ maxWidth: "480px" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <div
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "10px",
                    background: "#eef2ff",
                    color: "#4f46e5",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <UserPlus size={18} />
                </div>
                <div>
                  <h3 style={{ fontSize: "1.15rem", fontWeight: 700, color: "#0f172a" }}>
                    Assign Trainee Client
                  </h3>
                  <p style={{ fontSize: "0.75rem", color: "#64748b" }}>
                    Coach: <strong style={{ color: "#334155" }}>{activeAssignExpert.name}</strong>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveAssignExpert(null)}
                style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer" }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Search filter for user assignment */}
            <div style={{ position: "relative", marginBottom: "1rem" }}>
              <Search
                size={14}
                color="#94a3b8"
                style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)" }}
              />
              <input
                type="text"
                placeholder="Filter trainees by name or phone..."
                value={modalUserSearch}
                onChange={(e) => setModalUserSearch(e.target.value)}
                style={{
                  width: "100%",
                  height: "38px",
                  paddingLeft: "34px",
                  paddingRight: "12px",
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                  fontSize: "0.82rem",
                  color: "#0f172a",
                  outline: "none",
                }}
              />
            </div>

            {/* Trainees List */}
            <div style={{ maxHeight: "240px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "6px", marginBottom: "1.25rem" }}>
              {users
                .filter((u) => {
                  if (activeAssignExpert.assignedUserIds?.includes(u.uid || "")) return false;
                  if (!modalUserSearch.trim()) return true;
                  const q = modalUserSearch.toLowerCase().trim();
                  const name = [u.firstName, u.lastName].filter(Boolean).join(" ").toLowerCase();
                  const phone = u.phone?.toLowerCase() || "";
                  return name.includes(q) || phone.includes(q);
                })
                .map((u) => {
                  const uid = u.uid || "";
                  const isBlocked = u.accountStatus === "blocked";
                  const name = [u.firstName, u.lastName].filter(Boolean).join(" ").trim() || u.phone || "User";

                  return (
                    <div
                      key={uid}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "0.6rem 0.85rem",
                        background: "#f8fafc",
                        borderRadius: "8px",
                        border: "1px solid #eef2f6",
                      }}
                    >
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                          <p style={{ fontSize: "0.85rem", fontWeight: 600, color: "#0f172a" }}>{name}</p>
                          {isBlocked && (
                            <span style={{ fontSize: "10px", color: "#ef4444", fontWeight: 700, background: "#fef2f2", padding: "1px 6px", borderRadius: "999px" }}>
                              BLOCKED
                            </span>
                          )}
                        </div>
                        <p style={{ fontSize: "0.72rem", color: "#94a3b8" }}>📞 {u.phone || "—"}</p>
                      </div>

                      <button
                        onClick={() => activeAssignExpert.id && handleAssignUser(activeAssignExpert.id, uid)}
                        disabled={assigningExpertId === activeAssignExpert.id}
                        style={{
                          padding: "4px 10px",
                          borderRadius: "6px",
                          background: "#4f46e5",
                          color: "white",
                          border: "none",
                          fontSize: "0.75rem",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        Assign
                      </button>
                    </div>
                  );
                })}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button onClick={() => setActiveAssignExpert(null)} className="btn-ghost">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Onboard New Expert Modal */}
      {isAddModalOpen && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ maxWidth: "520px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <div
                  style={{
                    width: "34px",
                    height: "34px",
                    borderRadius: "10px",
                    background: "#eef2ff",
                    color: "#4f46e5",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Sparkles size={18} />
                </div>
                <div>
                  <h3 style={{ fontSize: "1.15rem", fontWeight: 700, color: "#0f172a" }}>
                    Onboard Certified Expert
                  </h3>
                  <p style={{ fontSize: "0.75rem", color: "#64748b" }}>
                    Add a new trainer, nutritionist or physiotherapist to the platform
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer", padding: "4px" }}
              >
                <X size={18} />
              </button>
            </div>

            {addError && (
              <div style={{ padding: "0.6rem 0.85rem", background: "#fef2f2", color: "#dc2626", borderRadius: "8px", fontSize: "0.8rem", marginBottom: "1rem" }}>
                {addError}
              </div>
            )}

            <form onSubmit={handleAddExpert} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#334155", marginBottom: "4px" }}>
                  Expert Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Dr. Arvind Ramesh"
                  value={addForm.name}
                  onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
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

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#334155", marginBottom: "4px" }}>
                    Specialization
                  </label>
                  <select
                    value={addForm.specialization}
                    onChange={(e) => setAddForm({ ...addForm, specialization: e.target.value })}
                    style={{
                      width: "100%",
                      height: "38px",
                      padding: "0 10px",
                      borderRadius: "8px",
                      border: "1px solid #e2e8f0",
                      fontSize: "0.82rem",
                      color: "#0f172a",
                      outline: "none",
                    }}
                  >
                    {SPEC_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {SPEC_EMOJIS[opt] || "⚡"} {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#334155", marginBottom: "4px" }}>
                    Initial Rating
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="1.0"
                    max="5.0"
                    value={addForm.rating}
                    onChange={(e) => setAddForm({ ...addForm, rating: Number(e.target.value) })}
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

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#334155", marginBottom: "4px" }}>
                    Phone Number
                  </label>
                  <input
                    type="text"
                    placeholder="+91 98765 43210"
                    value={addForm.phone}
                    onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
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
                    placeholder="expert@rashtraveer.com"
                    value={addForm.email}
                    onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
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
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="btn-ghost">
                  Cancel
                </button>
                <button type="submit" disabled={submittingAdd} className="btn-primary" style={{ opacity: submittingAdd ? 0.7 : 1 }}>
                  {submittingAdd ? "Onboarding..." : "Onboard Expert"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Main Page Container */}
      <div style={{ maxWidth: "1280px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        {/* Top Header Area */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
              <Users size={15} color="#6366f1" />
              <span style={{ fontSize: "0.8rem", color: "#6366f1", fontWeight: 600 }}>Expert & Coach Management</span>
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
              Expert Management
            </h1>
            <p style={{ color: "#94a3b8", fontSize: "0.85rem", marginTop: "2px" }}>
              Verify credentials, monitor ratings, and assign client caseloads to certified experts.
            </p>
          </div>

          {/* Right Header Buttons */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <button
              onClick={fetchData}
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
              <span>Refresh Data</span>
            </button>

            <button
              onClick={() => {
                setAddError(null);
                setIsAddModalOpen(true);
              }}
              style={{
                height: "38px",
                padding: "0 16px",
                background: "#4f46e5",
                color: "white",
                borderRadius: "10px",
                border: "none",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "0.82rem",
                fontWeight: 600,
                cursor: "pointer",
                boxShadow: "0 2px 8px rgba(79, 70, 229, 0.25)",
              }}
            >
              <Plus size={16} />
              <span>Onboard New Expert</span>
            </button>
          </div>
        </div>

        {/* Filter Tabs & Search Bar Card */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #edf2f7",
            borderRadius: "16px",
            padding: "0.85rem 1.25rem",
            boxShadow: "0 2px 10px rgba(0,0,0,0.02)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "1rem",
          }}
        >
          {/* Status Tabs */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            <button
              onClick={() => setFilterStatus("all")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "6px 14px",
                borderRadius: "10px",
                fontSize: "0.82rem",
                fontWeight: 700,
                cursor: "pointer",
                border: filterStatus === "all" ? "1px solid #c7d2fe" : "none",
                background: filterStatus === "all" ? "#f0effe" : "transparent",
                color: filterStatus === "all" ? "#4f46e5" : "#64748b",
              }}
            >
              <span>All Experts</span>
              <span style={{ fontSize: "11px", padding: "1px 6px", borderRadius: "999px", background: filterStatus === "all" ? "#4f46e5" : "#e2e8f0", color: filterStatus === "all" ? "white" : "#64748b" }}>
                {counts.total}
              </span>
            </button>

            <button
              onClick={() => setFilterStatus("verified")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "6px 14px",
                borderRadius: "10px",
                fontSize: "0.82rem",
                fontWeight: 600,
                cursor: "pointer",
                border: filterStatus === "verified" ? "1px solid #a7f3d0" : "none",
                background: filterStatus === "verified" ? "#ecfdf5" : "transparent",
                color: filterStatus === "verified" ? "#059669" : "#64748b",
              }}
            >
              <CheckCircle2 size={13} color="#059669" />
              <span>Verified</span>
              <span style={{ fontSize: "11px", padding: "1px 6px", borderRadius: "999px", background: filterStatus === "verified" ? "#059669" : "#e2e8f0", color: filterStatus === "verified" ? "white" : "#64748b" }}>
                {counts.verified}
              </span>
            </button>

            <button
              onClick={() => setFilterStatus("unverified")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "6px 14px",
                borderRadius: "10px",
                fontSize: "0.82rem",
                fontWeight: 600,
                cursor: "pointer",
                border: filterStatus === "unverified" ? "1px solid #fde68a" : "none",
                background: filterStatus === "unverified" ? "#fffbeb" : "transparent",
                color: filterStatus === "unverified" ? "#d97706" : "#64748b",
              }}
            >
              <ShieldAlert size={13} color="#d97706" />
              <span>Pending Verification</span>
              <span style={{ fontSize: "11px", padding: "1px 6px", borderRadius: "999px", background: filterStatus === "unverified" ? "#d97706" : "#e2e8f0", color: filterStatus === "unverified" ? "white" : "#64748b" }}>
                {counts.unverified}
              </span>
            </button>
          </div>

          {/* Search and Filters */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            <div style={{ position: "relative" }}>
              <Search
                size={14}
                color="#94a3b8"
                style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)" }}
              />
              <input
                type="text"
                placeholder="Search by name, specialization..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  height: "38px",
                  paddingLeft: "34px",
                  paddingRight: "12px",
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: "10px",
                  fontSize: "0.82rem",
                  color: "#334155",
                  outline: "none",
                  width: "230px",
                }}
              />
            </div>

            <select
              value={selectedSpecialization}
              onChange={(e) => setSelectedSpecialization(e.target.value)}
              style={{
                height: "38px",
                padding: "0 12px",
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                fontSize: "0.82rem",
                color: "#334155",
                outline: "none",
                cursor: "pointer",
              }}
            >
              <option value="All Specializations">All Specializations</option>
              {SPEC_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Experts Data Table Card */}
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
            <table style={{ width: "100%", minWidth: "900px", borderCollapse: "collapse", textAlign: "left" }}>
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
                  <th style={{ padding: "1rem 1.25rem" }}>EXPERT DETAILS ↕</th>
                  <th style={{ padding: "1rem 1.25rem" }}>SPECIALIZATION ↕</th>
                  <th style={{ padding: "1rem 1.25rem" }}>VERIFICATION STATUS ↕</th>
                  <th style={{ padding: "1rem 1.25rem" }}>RATING ↕</th>
                  <th style={{ padding: "1rem 1.25rem" }}>ASSIGNED CLIENTS ↕</th>
                  <th style={{ padding: "1rem 1.25rem", textAlign: "right" }}>ACTION</th>
                </tr>
              </thead>
              <tbody style={{ fontSize: "0.85rem" }}>
                {loading ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", padding: "4rem", color: "#94a3b8" }}>
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.75rem" }}>
                        <RefreshCw size={24} className="animate-spin text-indigo-600" />
                        <p style={{ fontSize: "0.85rem", color: "#64748b" }}>Loading experts & coach caseloads...</p>
                      </div>
                    </td>
                  </tr>
                ) : filteredExperts.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", padding: "3.5rem", color: "#94a3b8" }}>
                      No experts found matching the selected filter.
                    </td>
                  </tr>
                ) : (
                  filteredExperts.map((expert) => {
                    const avatarBg = getAvatarColor(expert.name);
                    const specPill = getSpecPill(expert.specialization);
                    const isVerifying = verifyingExpertId === expert.id;

                    return (
                      <tr
                        key={expert.id}
                        style={{
                          borderBottom: "1px solid #f8fafc",
                          transition: "background 0.15s ease",
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = "#f8fafc")}
                        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                      >
                        {/* Expert Details */}
                        <td style={{ padding: "1rem 1.25rem" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                            <div
                              style={{
                                width: "40px",
                                height: "40px",
                                borderRadius: "50%",
                                background: avatarBg,
                                color: "white",
                                fontWeight: 700,
                                fontSize: "0.82rem",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                flexShrink: 0,
                              }}
                            >
                              {getInitials(expert.name)}
                            </div>
                            <div>
                              <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                                <p style={{ fontWeight: 700, color: "#0f172a", lineHeight: 1.2 }}>
                                  {expert.name}
                                </p>
                                {expert.isVerified && (
                                  <ShieldCheck size={14} color="#10b981" />
                                )}
                              </div>
                              <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "0.75rem", color: "#64748b", marginTop: "2px" }}>
                                <span>✉️ {expert.email || "—"}</span>
                                <span>•</span>
                                <span>📞 {expert.phone || "—"}</span>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Specialization */}
                        <td style={{ padding: "1rem 1.25rem" }}>
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "5px",
                              padding: "4px 12px",
                              borderRadius: "10px",
                              fontSize: "0.75rem",
                              fontWeight: 600,
                              background: specPill.bg,
                              color: specPill.color,
                              border: `1px solid ${specPill.border}`,
                            }}
                          >
                            <span>{specPill.emoji}</span>
                            <span>{expert.specialization}</span>
                          </span>
                        </td>

                        {/* Verification Status */}
                        <td style={{ padding: "1rem 1.25rem" }}>
                          {expert.isVerified ? (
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
                              Verified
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
                                background: "#fffbeb",
                                color: "#d97706",
                                border: "1px solid #fde68a",
                              }}
                            >
                              <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#f59e0b" }} />
                              Pending
                            </span>
                          )}
                        </td>

                        {/* Rating */}
                        <td style={{ padding: "1rem 1.25rem" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                            <Star size={14} fill="#f59e0b" color="#f59e0b" />
                            <strong style={{ color: "#0f172a", fontSize: "0.88rem" }}>
                              {expert.rating ? expert.rating.toFixed(1) : "4.9"}
                            </strong>
                          </div>
                        </td>

                        {/* Assigned Clients */}
                        <td style={{ padding: "1rem 1.25rem" }}>
                          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                              <span
                                style={{
                                  fontSize: "0.75rem",
                                  fontWeight: 700,
                                  color: (expert.assignedUserIds?.length || 0) > 0 ? "#4f46e5" : "#94a3b8",
                                  background: (expert.assignedUserIds?.length || 0) > 0 ? "#eef2ff" : "#f1f5f9",
                                  padding: "2px 8px",
                                  borderRadius: "6px",
                                }}
                              >
                                {expert.assignedUserIds?.length || 0} Clients
                              </span>
                            </div>

                            {/* Client names pills */}
                            <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
                              {(expert.assignedUserIds || []).slice(0, 3).map((uid) => {
                                const uDetails = usersMap.get(uid);
                                return (
                                  <span
                                    key={uid}
                                    style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "3px",
                                      background: "#f8fafc",
                                      border: "1px solid #e2e8f0",
                                      borderRadius: "6px",
                                      padding: "1px 6px",
                                      fontSize: "11px",
                                      color: "#334155",
                                    }}
                                  >
                                    <span>{uDetails?.displayName || "Trainee"}</span>
                                    <button
                                      onClick={() => expert.id && handleRemoveUser(expert.id, uid)}
                                      style={{ background: "none", border: "none", cursor: "pointer", color: "#94a3b8", padding: 0 }}
                                    >
                                      <X size={10} />
                                    </button>
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        </td>

                        {/* Action */}
                        <td style={{ padding: "1rem 1.25rem", textAlign: "right" }}>
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "6px" }}>
                            {/* Assign Client Button */}
                            <button
                              onClick={() => {
                                setModalUserSearch("");
                                setActiveAssignExpert(expert);
                              }}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                                padding: "5px 12px",
                                borderRadius: "8px",
                                fontSize: "0.75rem",
                                fontWeight: 600,
                                background: "#f0effe",
                                color: "#4f46e5",
                                border: "1px solid #e0e7ff",
                                cursor: "pointer",
                              }}
                            >
                              <UserPlus size={12} />
                              <span>Assign Client</span>
                            </button>

                            {/* Verify / Revoke Toggle Button */}
                            <button
                              disabled={isVerifying}
                              onClick={() => handleToggleVerify(expert)}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                                padding: "4px 10px",
                                borderRadius: "8px",
                                fontSize: "0.75rem",
                                fontWeight: 600,
                                background: expert.isVerified ? "#fff5f5" : "#ecfdf5",
                                color: expert.isVerified ? "#e11d48" : "#059669",
                                border: expert.isVerified ? "1px solid #fecdd3" : "1px solid #a7f3d0",
                                cursor: "pointer",
                                opacity: isVerifying ? 0.6 : 1,
                              }}
                            >
                              {expert.isVerified ? <ShieldAlert size={12} /> : <ShieldCheck size={12} />}
                              <span>{expert.isVerified ? "Revoke" : "Verify"}</span>
                            </button>

                            <button
                              onClick={() => setActiveAssignExpert(expert)}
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
                              <MoreVertical size={14} />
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
                <p style={{ fontSize: "0.85rem", color: "#64748b" }}>Loading experts & coaches...</p>
              </div>
            ) : filteredExperts.length === 0 ? (
              <div style={{ textAlign: "center", padding: "3rem", color: "#94a3b8" }}>
                No experts match criteria.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {filteredExperts.map((expert) => {
                  const avatarBg = getAvatarColor(expert.name);
                  const specPill = getSpecPill(expert.specialization);
                  const isVerifying = verifyingExpertId === expert.id;

                  return (
                    <div
                      key={expert.id}
                      style={{
                        background: "#f8fafc",
                        border: "1px solid #eef2f6",
                        borderRadius: "14px",
                        padding: "1rem",
                        display: "flex",
                        flexDirection: "column",
                        gap: "0.75rem",
                      }}
                    >
                      {/* Top Row: Avatar + Name + Rating */}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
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
                            {getInitials(expert.name)}
                          </div>
                          <div>
                            <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                              <p style={{ fontWeight: 700, color: "#0f172a", fontSize: "0.9rem" }}>
                                {expert.name}
                              </p>
                              {expert.isVerified && (
                                <ShieldCheck size={14} color="#10b981" />
                              )}
                            </div>
                            <p style={{ fontSize: "0.72rem", color: "#64748b" }}>📞 {expert.phone || "—"}</p>
                          </div>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: "3px" }}>
                          <Star size={13} color="#f59e0b" fill="#f59e0b" />
                          <span style={{ fontWeight: 700, color: "#0f172a", fontSize: "0.85rem" }}>
                            {expert.rating ? expert.rating.toFixed(1) : "4.9"}
                          </span>
                        </div>
                      </div>

                      {/* Middle Row: Specialization & Verification status */}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #eef2f6", paddingTop: "0.6rem" }}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                            padding: "3px 10px",
                            borderRadius: "999px",
                            fontSize: "0.72rem",
                            fontWeight: 600,
                            background: specPill.bg,
                            color: specPill.color,
                            border: `1px solid ${specPill.border}`,
                          }}
                        >
                          <span>{specPill.emoji}</span>
                          <span>{expert.specialization || "General Trainer"}</span>
                        </span>

                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "3px",
                            padding: "2px 8px",
                            borderRadius: "999px",
                            fontSize: "10px",
                            fontWeight: 700,
                            background: expert.isVerified ? "#ecfdf5" : "#fffbeb",
                            color: expert.isVerified ? "#059669" : "#d97706",
                            border: expert.isVerified ? "1px solid #a7f3d0" : "1px solid #fde68a",
                          }}
                        >
                          {expert.isVerified ? "VERIFIED" : "PENDING"}
                        </span>
                      </div>

                      {/* Bottom Action Row: Assigned clients + Buttons */}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #eef2f6", paddingTop: "0.6rem" }}>
                        <span style={{ fontSize: "0.75rem", color: "#4f46e5", fontWeight: 700 }}>
                          {expert.assignedUserIds?.length || 0} Clients
                        </span>

                        <div style={{ display: "flex", gap: "0.4rem" }}>
                          <button
                            disabled={isVerifying}
                            onClick={() => handleToggleVerify(expert)}
                            style={{
                              padding: "4px 10px",
                              borderRadius: "8px",
                              fontSize: "0.72rem",
                              fontWeight: 600,
                              background: expert.isVerified ? "#fff5f5" : "#ecfdf5",
                              color: expert.isVerified ? "#e11d48" : "#059669",
                              border: expert.isVerified ? "1px solid #fecdd3" : "1px solid #a7f3d0",
                              cursor: "pointer",
                            }}
                          >
                            {expert.isVerified ? "Revoke" : "Verify"}
                          </button>

                          <button
                            onClick={() => {
                              setModalUserSearch("");
                              setActiveAssignExpert(expert);
                            }}
                            style={{
                              padding: "4px 10px",
                              borderRadius: "8px",
                              fontSize: "0.72rem",
                              fontWeight: 600,
                              background: "#4f46e5",
                              color: "white",
                              border: "none",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              gap: "3px",
                            }}
                          >
                            <UserPlus size={11} />
                            <span>Assign</span>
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

        {/* 4 Metric Cards Row (Placed at bottom so table is directly visible) */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: "1.25rem", marginTop: "1rem" }}>
          {/* Card 1: Total Experts */}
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
                <Users size={18} />
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "#64748b" }}>Total Experts</p>
                <p style={{ fontSize: "1.75rem", fontWeight: 800, color: "#0f172a", lineHeight: 1.1, marginTop: "2px" }}>
                  {counts.total}
                </p>
              </div>
            </div>
            <p style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "0.85rem" }}>
              Certified fitness professionals
            </p>
          </div>

          {/* Card 2: Verified Coaches */}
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
                <CheckCircle2 size={18} />
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "#64748b" }}>Verified Coaches</p>
                <p style={{ fontSize: "1.75rem", fontWeight: 800, color: "#10b981", lineHeight: 1.1, marginTop: "2px" }}>
                  {counts.verified}
                </p>
              </div>
            </div>
            <p style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "0.85rem" }}>
              Active and approved on platform
            </p>
          </div>

          {/* Card 3: Active Client Caseload */}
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
                  background: "#fff7ed",
                  color: "#ea580c",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <UserCheck size={18} />
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "#64748b" }}>Active Caseload</p>
                <p style={{ fontSize: "1.75rem", fontWeight: 800, color: "#ea580c", lineHeight: 1.1, marginTop: "2px" }}>
                  {counts.totalClients}
                </p>
              </div>
            </div>
            <p style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "0.85rem" }}>
              Assigned user trainees
            </p>
          </div>

          {/* Card 4: Average Rating */}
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
                <Star size={18} />
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "#64748b" }}>Average Rating</p>
                <p style={{ fontSize: "1.75rem", fontWeight: 800, color: "#0f172a", lineHeight: 1.1, marginTop: "2px" }}>
                  {counts.avgRating} <span style={{ fontSize: "1.1rem", color: "#f59e0b" }}>⭐</span>
                </p>
              </div>
            </div>
            <p style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "0.85rem" }}>
              From trainee feedback & reviews
            </p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
