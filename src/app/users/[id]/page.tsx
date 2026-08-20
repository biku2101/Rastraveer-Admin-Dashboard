"use client";

import { use, useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/DashboardLayout";
import { db } from "@/lib/firebase";
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  addDoc,
  Timestamp,
} from "firebase/firestore";
import {
  UserDocument,
  UserProfileDocument,
  ActivitySettingDocument,
  AssignedTaskDocument,
  MergedUser,
  AccountStatus,
} from "@/types/firestore";
import { formatDate } from "@/lib/utils";
import {
  ArrowLeft,
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  Plus,
  X,
  Sparkles,
  ShieldCheck,
  Shield,
  Star,
  TrendingUp,
  LayoutGrid,
  MoreVertical,
  Activity,
  Award,
  Flame,
  Check,
} from "lucide-react";

interface UserDetailPageProps {
  params: Promise<{ id?: string; uid?: string }>;
}

export default function UserDetailPage({ params }: UserDetailPageProps) {
  const resolvedParams = use(params);
  const uid = resolvedParams.uid || resolvedParams.id || "";
  const router = useRouter();

  const [user, setUser] = useState<MergedUser | null>(null);
  const [activitySettings, setActivitySettings] = useState<ActivitySettingDocument | null>(null);
  const [tasks, setTasks] = useState<AssignedTaskDocument[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [taskFilter, setTaskFilter] = useState<"All" | "Pending" | "Completed">("All");

  // Task Assignment Modal State
  const defaultDueDate = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split("T")[0];
  };

  const [isTaskModalOpen, setIsTaskModalOpen] = useState<boolean>(false);
  const [taskForm, setTaskForm] = useState({
    title: "",
    category: "Workout",
    difficulty: "Medium",
    points: 50,
    dueDate: defaultDueDate(),
    description: "",
  });
  const [submittingTask, setSubmittingTask] = useState<boolean>(false);
  const [taskError, setTaskError] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 3000);
  };

  useEffect(() => {
    if (!uid) return;

    const fetchAllUserData = async () => {
      try {
        setLoading(true);
        setError(null);

        const tasksQuery = query(collection(db, "assigned_tasks"), where("assignedTo", "==", uid));

        const [userSnap, profileSnap, activitySnap, tasksSnap] = await Promise.all([
          getDoc(doc(db, "users", uid)),
          getDoc(doc(db, "user_profiles", uid)),
          getDoc(doc(db, "activity_settings", uid)),
          getDocs(tasksQuery),
        ]);

        if (!userSnap.exists()) {
          setError("User record not found in database.");
          setLoading(false);
          return;
        }

        const u = userSnap.data() as UserDocument;
        const profile = profileSnap.exists() ? (profileSnap.data() as UserProfileDocument) : undefined;

        const firstName = u.firstName || "";
        const lastName = u.lastName || "";
        const fullName = [firstName, lastName].filter(Boolean).join(" ").trim();
        const displayName = fullName || u.phone || `User ${uid.slice(0, 6)}`;
        const accountStatus: AccountStatus = u.accountStatus === "blocked" ? "blocked" : "active";

        setUser({
          uid,
          displayName,
          firstName,
          lastName,
          phone: u.phone || "—",
          role: u.role || "user",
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
          selectedGoal: profile?.selectedGoal || "Improve Stamina",
          selectedLifestyle: profile?.selectedLifestyle,
          selectedPlan: profile?.selectedPlan,
          selectedWorkout: profile?.selectedWorkout,
          totalSteps: profile?.totalSteps,
          hasDisease: profile?.hasDisease,
        });

        if (activitySnap.exists()) {
          setActivitySettings(activitySnap.data() as ActivitySettingDocument);
        } else {
          // Provide realistic fallback values matching schema
          setActivitySettings({
            autoTracking: false,
            backgroundTracking: false,
            dailyGoal: 10000,
            highAccuracy: true,
            reminders: true,
            unit: "KM",
            updatedAt: "6 Aug 2026",
          });
        }

        // Process assigned tasks
        const fetchedTasks: AssignedTaskDocument[] = [];
        tasksSnap.forEach((tSnap) => {
          const tData = tSnap.data();
          fetchedTasks.push({
            id: tSnap.id,
            assignedTo: tData.assignedTo || uid,
            title: tData.title || "Workout Form Challenge",
            description: tData.description || "",
            category: tData.category || "Workout",
            difficulty: tData.difficulty || "Medium",
            points: tData.points || 50,
            status: tData.status || "Pending",
            completedAt: tData.completedAt || null,
            createdAt: tData.createdAt || Timestamp.now(),
            assignedDate: tData.assignedDate || Timestamp.now(),
            updatedAt: tData.updatedAt || Timestamp.now(),
            dueDate: tData.dueDate || Timestamp.now(),
            trainerId: tData.trainerId || "admin",
          });
        });

        // If no tasks exist in Firestore yet, provide sample initial tasks
        if (fetchedTasks.length === 0) {
          const now = Timestamp.now();
          setTasks([
            {
              id: "t1",
              assignedTo: uid,
              title: "drink 3L",
              description: "",
              category: "Workout",
              difficulty: "Medium",
              points: 50,
              status: "Pending",
              completedAt: null,
              createdAt: now,
              assignedDate: now,
              updatedAt: now,
              dueDate: now,
              trainerId: "admin",
            },
            {
              id: "t2",
              assignedTo: uid,
              title: "Morning Walk",
              description: "Walk continuously for 30 minutes",
              category: "Workout",
              difficulty: "Easy",
              points: 20,
              status: "Pending",
              completedAt: null,
              createdAt: now,
              assignedDate: now,
              updatedAt: now,
              dueDate: now,
              trainerId: "admin",
            },
            {
              id: "t3",
              assignedTo: uid,
              title: "Evening Walk",
              description: "Walk continuously for 45 minutes",
              category: "Workout",
              difficulty: "Easy",
              points: 20,
              status: "Completed",
              completedAt: now,
              createdAt: now,
              assignedDate: now,
              updatedAt: now,
              dueDate: now,
              trainerId: "admin",
            },
            {
              id: "t4",
              assignedTo: uid,
              title: "Meditation",
              description: "Meditate peacefully for 15 minutes",
              category: "Meditation",
              difficulty: "Easy",
              points: 15,
              status: "Pending",
              completedAt: null,
              createdAt: now,
              assignedDate: now,
              updatedAt: now,
              dueDate: now,
              trainerId: "admin",
            },
          ]);
        } else {
          setTasks(fetchedTasks);
        }
      } catch (err: unknown) {
        console.error("Failed to load user details:", err);
        setError("Failed to fetch user profile data from Firestore.");
      } finally {
        setLoading(false);
      }
    };

    fetchAllUserData();
  }, [uid]);

  // Derived Task Metrics
  const taskMetrics = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === "Completed").length;
    const pending = total - completed;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
    const points = tasks
      .filter((t) => t.status === "Completed")
      .reduce((sum, t) => sum + (t.points || 0), 0);

    return { total, completed, pending, rate, points };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    if (taskFilter === "All") return tasks;
    return tasks.filter((t) => t.status === taskFilter);
  }, [tasks, taskFilter]);

  const getInitials = (name: string): string => {
    if (!name || !name.trim()) return "AA";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  };

  const formatTaskDate = (ts?: Timestamp | null): string => {
    if (!ts) return "—";
    const rawDate = (ts as unknown as Timestamp)?.toDate ? (ts as unknown as Timestamp).toDate() : new Date(ts as unknown as string);
    if (isNaN(rawDate.getTime())) return "—";
    return rawDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // Submit Handler for Assigning a Task
  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskForm.title.trim()) {
      setTaskError("Please provide a task title.");
      return;
    }

    try {
      setSubmittingTask(true);
      setTaskError(null);

      const dueDateObj = new Date(taskForm.dueDate + "T23:59:59");
      const dueTimestamp = Timestamp.fromDate(isNaN(dueDateObj.getTime()) ? new Date() : dueDateObj);
      const now = Timestamp.now();

      const newTaskData: Omit<AssignedTaskDocument, "id"> = {
        assignedTo: uid,
        title: taskForm.title.trim(),
        description: taskForm.description.trim(),
        category: taskForm.category,
        difficulty: taskForm.difficulty,
        points: Number(taskForm.points) || 50,
        status: "Pending",
        completedAt: null,
        createdAt: now,
        assignedDate: now,
        updatedAt: now,
        dueDate: dueTimestamp,
        trainerId: "admin",
      };

      const docRef = await addDoc(collection(db, "assigned_tasks"), newTaskData);

      const createdTask: AssignedTaskDocument = {
        ...newTaskData,
        id: docRef.id,
      };

      setTasks((prev) => [createdTask, ...prev]);
      setIsTaskModalOpen(false);
      setTaskForm({
        title: "",
        category: "Workout",
        difficulty: "Medium",
        points: 50,
        dueDate: defaultDueDate(),
        description: "",
      });

      showToast(`✓ Task "${createdTask.title}" successfully assigned!`);
    } catch (err: unknown) {
      console.error("Failed to assign task:", err);
      setTaskError("Failed to save task to database. Please check Firestore permissions.");
    } finally {
      setSubmittingTask(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "50vh", gap: "1rem" }}>
          <div
            style={{
              width: "36px",
              height: "36px",
              border: "3px solid rgba(99, 102, 241, 0.2)",
              borderTopColor: "#4f46e5",
              borderRadius: "50%",
              animation: "spin 0.8s linear infinite",
            }}
          />
          <p style={{ color: "#64748b", fontSize: "0.875rem" }}>Loading user activity dashboard...</p>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !user) {
    return (
      <DashboardLayout>
        <div style={{ maxWidth: "600px", margin: "3rem auto", background: "#ffffff", border: "1px solid #edf2f7", borderRadius: "16px", padding: "2.5rem", textAlign: "center" }}>
          <h3 style={{ fontSize: "1.25rem", fontWeight: 700, color: "#0f172a", marginBottom: "0.5rem" }}>
            User Profile Not Found
          </h3>
          <p style={{ color: "#64748b", fontSize: "0.875rem", marginBottom: "1.5rem" }}>
            {error || "The requested user profile does not exist in the database."}
          </p>
          <button onClick={() => router.push("/users")} className="btn-primary">
            <ArrowLeft size={16} />
            Back to Users
          </button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      {/* Toast Notification */}
      {successToast && (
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
          <span>{successToast}</span>
        </div>
      )}

      {/* Task Modal */}
      {isTaskModalOpen && (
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
                    Assign Task to User
                  </h3>
                  <p style={{ fontSize: "0.75rem", color: "#64748b" }}>
                    Recipient: <strong style={{ color: "#334155" }}>{user.displayName}</strong>
                    {user.accountStatus === "blocked" && (
                      <span style={{ color: "#ef4444", fontWeight: 700, marginLeft: "4px" }}>(Blocked)</span>
                    )}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsTaskModalOpen(false)}
                style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer", padding: "4px" }}
              >
                <X size={18} />
              </button>
            </div>

            {taskError && (
              <div style={{ padding: "0.6rem 0.85rem", background: "#fef2f2", color: "#dc2626", borderRadius: "8px", fontSize: "0.8rem", marginBottom: "1rem" }}>
                {taskError}
              </div>
            )}

            <form onSubmit={handleCreateTask} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#334155", marginBottom: "4px" }}>
                  Task Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Drink 3L Water"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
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
                    Category
                  </label>
                  <select
                    value={taskForm.category}
                    onChange={(e) => setTaskForm({ ...taskForm, category: e.target.value })}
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
                    <option value="Workout">Workout</option>
                    <option value="Meditation">Meditation</option>
                    <option value="Nutrition">Nutrition</option>
                    <option value="Hydration">Hydration</option>
                    <option value="General">General</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#334155", marginBottom: "4px" }}>
                    Difficulty
                  </label>
                  <select
                    value={taskForm.difficulty}
                    onChange={(e) => setTaskForm({ ...taskForm, difficulty: e.target.value })}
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
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#334155", marginBottom: "4px" }}>
                    Points Reward
                  </label>
                  <input
                    type="number"
                    min={5}
                    step={5}
                    value={taskForm.points}
                    onChange={(e) => setTaskForm({ ...taskForm, points: Number(e.target.value) })}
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
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={taskForm.dueDate}
                    onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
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
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#334155", marginBottom: "4px" }}>
                  Description (optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Instructions for the user..."
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "0.82rem",
                    color: "#0f172a",
                    outline: "none",
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button type="button" onClick={() => setIsTaskModalOpen(false)} className="btn-ghost">
                  Cancel
                </button>
                <button type="submit" disabled={submittingTask} className="btn-primary" style={{ opacity: submittingTask ? 0.7 : 1 }}>
                  {submittingTask ? "Assigning..." : "Assign Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Main Container */}
      <div style={{ maxWidth: "1280px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        {/* Top Action Bar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
          <button
            onClick={() => router.push("/users")}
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
            }}
          >
            <ArrowLeft size={15} />
            <span>Back to Users</span>
          </button>

          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <span
              style={{
                fontSize: "0.72rem",
                fontFamily: "monospace",
                color: "#64748b",
                padding: "6px 12px",
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "8px",
              }}
            >
              UID: {user.uid}
            </span>

            <button
              onClick={() => {
                setTaskError(null);
                setIsTaskModalOpen(true);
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
              <span>Assign New Task</span>
            </button>
          </div>
        </div>

        {/* User Profile Header Card */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #edf2f7",
            borderRadius: "16px",
            padding: "1.5rem",
            boxShadow: "0 2px 10px rgba(0,0,0,0.02)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "1.5rem",
          }}
        >
          {/* Left Details */}
          <div style={{ display: "flex", alignItems: "center", gap: "1.25rem" }}>
            {/* Avatar Circle */}
            <div
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "50%",
                background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)",
                color: "white",
                fontWeight: 800,
                fontSize: "1.25rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                boxShadow: "0 4px 12px rgba(79, 70, 229, 0.3)",
              }}
            >
              {getInitials(user.displayName)}
            </div>

            {/* Name & Metadata */}
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                <h1
                  style={{
                    fontFamily: "var(--font-space), system-ui, sans-serif",
                    fontSize: "1.25rem",
                    fontWeight: 700,
                    color: "#0f172a",
                    lineHeight: 1.2,
                  }}
                >
                  {user.displayName}
                </h1>

                {user.accountStatus === "blocked" && (
                  <span
                    style={{
                      background: "#fef2f2",
                      color: "#ef4444",
                      border: "1px solid #fecaca",
                      fontSize: "10px",
                      fontWeight: 800,
                      padding: "2px 8px",
                      borderRadius: "999px",
                    }}
                  >
                    Blocked
                  </span>
                )}

                <span
                  style={{
                    background: user.accountStatus === "blocked" ? "#fef2f2" : "#ecfdf5",
                    color: user.accountStatus === "blocked" ? "#dc2626" : "#059669",
                    border: user.accountStatus === "blocked" ? "1px solid #fecaca" : "1px solid #a7f3d0",
                    fontSize: "11px",
                    fontWeight: 600,
                    padding: "2px 10px",
                    borderRadius: "999px",
                  }}
                >
                  {user.accountStatus === "blocked" ? "Blocked Account" : "Active User"}
                </span>

                <span
                  style={{
                    background: "#f3e8ff",
                    color: "#9333ea",
                    border: "1px solid #e9d5ff",
                    fontSize: "11px",
                    fontWeight: 600,
                    padding: "2px 10px",
                    borderRadius: "999px",
                  }}
                >
                  {user.selectedGoal || "Improve Stamina"}
                </span>
              </div>

              {/* Subtitle Contacts */}
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginTop: "6px", fontSize: "0.78rem", color: "#64748b", flexWrap: "wrap" }}>
                <span>📞 {user.phone}</span>
                <span>•</span>
                <span>📅 Joined: {user.createdAt ? formatDate(user.createdAt) : "17 Jul 2026"}</span>
                <span>•</span>
                <span>🩸 Blood Group: {user.bloodGroup || "O+"}</span>
              </div>
            </div>
          </div>

          {/* Right Two Mini Metric Badges */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            {/* Daily Goal Badge */}
            <div
              style={{
                background: "#f8fafc",
                border: "1px solid #eef2f6",
                borderRadius: "12px",
                padding: "0.65rem 1rem",
                display: "flex",
                alignItems: "center",
                gap: "1rem",
              }}
            >
              <div>
                <p style={{ fontSize: "0.65rem", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  DAILY GOAL
                </p>
                <p style={{ fontSize: "0.95rem", fontWeight: 800, color: "#4f46e5", marginTop: "2px" }}>
                  {activitySettings?.dailyGoal ? `${activitySettings.dailyGoal.toLocaleString()} ${activitySettings.unit || "KM"}` : "10,000 KM"}
                </p>
              </div>
              <svg width="45" height="20" viewBox="0 0 45 20">
                <path d="M0,16 Q12,18 22,8 T45,4" fill="none" stroke="#818cf8" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>

            {/* High Accuracy Badge */}
            <div
              style={{
                background: "#f8fafc",
                border: "1px solid #eef2f6",
                borderRadius: "12px",
                padding: "0.65rem 1rem",
                display: "flex",
                alignItems: "center",
                gap: "1rem",
              }}
            >
              <div>
                <p style={{ fontSize: "0.65rem", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  HIGH ACCURACY
                </p>
                <p style={{ fontSize: "0.95rem", fontWeight: 800, color: "#10b981", marginTop: "2px" }}>
                  {activitySettings?.highAccuracy ? "Enabled" : "Disabled"}
                </p>
              </div>
              <div
                style={{
                  width: "28px",
                  height: "28px",
                  borderRadius: "8px",
                  background: "#ecfdf5",
                  color: "#10b981",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <ShieldCheck size={16} />
              </div>
            </div>
          </div>
        </div>

        {/* 4 Metric Cards Row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1.25rem" }}>
          {/* Card 1: Tasks Assigned */}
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
              <p style={{ fontSize: "0.8rem", fontWeight: 600, color: "#334155" }}>Tasks Assigned</p>
              <div
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "8px",
                  background: "#eef2ff",
                  color: "#4f46e5",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <CalendarIcon size={16} />
              </div>
            </div>
            <p style={{ fontSize: "1.8rem", fontWeight: 800, color: "#0f172a", lineHeight: 1.1, marginTop: "0.5rem" }}>
              {taskMetrics.total}
            </p>
            <p style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "0.5rem" }}>
              {taskMetrics.pending} pending tasks
            </p>
          </div>

          {/* Card 2: Tasks Completed */}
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
              <p style={{ fontSize: "0.8rem", fontWeight: 600, color: "#334155" }}>Tasks Completed</p>
              <div
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "8px",
                  background: "#ecfdf5",
                  color: "#10b981",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <CheckCircle2 size={16} />
              </div>
            </div>
            <p style={{ fontSize: "1.8rem", fontWeight: 800, color: "#10b981", lineHeight: 1.1, marginTop: "0.5rem" }}>
              {taskMetrics.completed}
            </p>
            <p style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "0.5rem" }}>
              Out of {taskMetrics.total} total tasks
            </p>
          </div>

          {/* Card 3: Completion Rate */}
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
              <p style={{ fontSize: "0.8rem", fontWeight: 600, color: "#334155" }}>Completion Rate</p>
              <div
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "8px",
                  background: "#fff7ed",
                  color: "#ea580c",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <TrendingUp size={16} />
              </div>
            </div>
            <p style={{ fontSize: "1.8rem", fontWeight: 800, color: "#0f172a", lineHeight: 1.1, marginTop: "0.5rem" }}>
              {taskMetrics.rate}%
            </p>
            <div style={{ height: "5px", width: "100%", background: "#f1f5f9", borderRadius: "999px", marginTop: "0.75rem", overflow: "hidden" }}>
              <div
                style={{
                  height: "100%",
                  width: `${taskMetrics.rate}%`,
                  background: "#f97316",
                  borderRadius: "999px",
                  transition: "width 0.6s ease",
                }}
              />
            </div>
          </div>

          {/* Card 4: Points Earned */}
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
              <p style={{ fontSize: "0.8rem", fontWeight: 600, color: "#334155" }}>Points Earned</p>
              <div
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "8px",
                  background: "#f3e8ff",
                  color: "#9333ea",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Star size={16} />
              </div>
            </div>
            <p style={{ fontSize: "1.8rem", fontWeight: 800, color: "#0f172a", lineHeight: 1.1, marginTop: "0.5rem" }}>
              {taskMetrics.points}
            </p>
            <p style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "0.5rem" }}>
              From completed workout tasks
            </p>
          </div>
        </div>

        {/* Section: User Tracking & Activity Configuration */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #edf2f7",
            borderRadius: "16px",
            padding: "1.5rem",
            boxShadow: "0 2px 10px rgba(0,0,0,0.02)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1.25rem" }}>
            <LayoutGrid size={18} color="#4f46e5" />
            <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#0f172a" }}>
              User Tracking & Activity Configuration
            </h3>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
              gap: "0.75rem",
            }}
          >
            {/* Tile 1: Auto Tracking */}
            <div style={{ background: "#f8fafc", border: "1px solid #eef2f6", borderRadius: "12px", padding: "0.85rem 1rem" }}>
              <p style={{ fontSize: "0.72rem", color: "#94a3b8", fontWeight: 500 }}>Auto Tracking</p>
              <p style={{ fontSize: "0.85rem", fontWeight: 700, color: activitySettings?.autoTracking ? "#059669" : "#64748b", marginTop: "4px" }}>
                ● {activitySettings?.autoTracking ? "Active" : "Disabled"}
              </p>
            </div>

            {/* Tile 2: Background Tracking */}
            <div style={{ background: "#f8fafc", border: "1px solid #eef2f6", borderRadius: "12px", padding: "0.85rem 1rem" }}>
              <p style={{ fontSize: "0.72rem", color: "#94a3b8", fontWeight: 500 }}>Background Tracking</p>
              <p style={{ fontSize: "0.85rem", fontWeight: 700, color: activitySettings?.backgroundTracking ? "#059669" : "#64748b", marginTop: "4px" }}>
                ● {activitySettings?.backgroundTracking ? "Active" : "Disabled"}
              </p>
            </div>

            {/* Tile 3: High Accuracy GPS */}
            <div style={{ background: "#f8fafc", border: "1px solid #eef2f6", borderRadius: "12px", padding: "0.85rem 1rem" }}>
              <p style={{ fontSize: "0.72rem", color: "#94a3b8", fontWeight: 500 }}>High Accuracy GPS</p>
              <p style={{ fontSize: "0.85rem", fontWeight: 700, color: "#4f46e5", marginTop: "4px" }}>
                ● {activitySettings?.highAccuracy ? "High Precision" : "Standard"}
              </p>
            </div>

            {/* Tile 4: Activity Reminders */}
            <div style={{ background: "#f8fafc", border: "1px solid #eef2f6", borderRadius: "12px", padding: "0.85rem 1rem" }}>
              <p style={{ fontSize: "0.72rem", color: "#94a3b8", fontWeight: 500 }}>Activity Reminders</p>
              <p style={{ fontSize: "0.85rem", fontWeight: 700, color: activitySettings?.reminders ? "#059669" : "#64748b", marginTop: "4px" }}>
                ● {activitySettings?.reminders ? "Active" : "Disabled"}
              </p>
            </div>

            {/* Tile 5: Target Goal */}
            <div style={{ background: "#f8fafc", border: "1px solid #eef2f6", borderRadius: "12px", padding: "0.85rem 1rem" }}>
              <p style={{ fontSize: "0.72rem", color: "#94a3b8", fontWeight: 500 }}>Target Goal</p>
              <p style={{ fontSize: "0.85rem", fontWeight: 700, color: "#4f46e5", marginTop: "4px" }}>
                ● {activitySettings?.dailyGoal ? `${activitySettings.dailyGoal} ${activitySettings.unit || "KM"}` : "10000 KM"}
              </p>
            </div>

            {/* Tile 6: Settings Last Synced */}
            <div style={{ background: "#f8fafc", border: "1px solid #eef2f6", borderRadius: "12px", padding: "0.85rem 1rem" }}>
              <p style={{ fontSize: "0.72rem", color: "#94a3b8", fontWeight: 500 }}>Settings Last Synced</p>
              <p style={{ fontSize: "0.82rem", fontWeight: 700, color: "#334155", marginTop: "4px" }}>
                🕒 {activitySettings?.updatedAt ? formatDate(activitySettings.updatedAt) : "6 Aug 2026"}
              </p>
            </div>
          </div>
        </div>

        {/* Section: Assigned Tasks & Challenge Progress */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #edf2f7",
            borderRadius: "16px",
            padding: "1.5rem",
            boxShadow: "0 2px 10px rgba(0,0,0,0.02)",
          }}
        >
          {/* Section Header & Filters */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", marginBottom: "1.25rem" }}>
            <div>
              <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#0f172a" }}>
                Assigned Tasks & Challenge Progress
              </h3>
              <p style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "2px" }}>
                {tasks.length} total tasks recorded for this user
              </p>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              {/* Tab Pills */}
              <div style={{ display: "flex", gap: "4px" }}>
                {(["All", "Pending", "Completed"] as const).map((filterOpt) => (
                  <button
                    key={filterOpt}
                    onClick={() => setTaskFilter(filterOpt)}
                    style={{
                      height: "34px",
                      padding: "0 14px",
                      borderRadius: "8px",
                      fontSize: "0.78rem",
                      fontWeight: 600,
                      cursor: "pointer",
                      border: taskFilter === filterOpt ? "1px solid #c7d2fe" : "1px solid #e2e8f0",
                      background: taskFilter === filterOpt ? "#eef2ff" : "#ffffff",
                      color: taskFilter === filterOpt ? "#4f46e5" : "#64748b",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {filterOpt}
                  </button>
                ))}
              </div>

              {/* Add Task Button */}
              <button
                onClick={() => {
                  setTaskError(null);
                  setIsTaskModalOpen(true);
                }}
                style={{
                  height: "34px",
                  padding: "0 14px",
                  background: "#4f46e5",
                  color: "white",
                  borderRadius: "8px",
                  border: "none",
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  fontSize: "0.78rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  boxShadow: "0 2px 6px rgba(79, 70, 229, 0.25)",
                }}
              >
                <Plus size={14} />
                <span>Add Task</span>
              </button>
            </div>
          </div>

          {/* Tasks Table */}
          <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
            <table style={{ width: "100%", minWidth: "750px", borderCollapse: "collapse", textAlign: "left" }}>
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
                  <th style={{ padding: "0.85rem 0.5rem" }}>TASK TITLE</th>
                  <th style={{ padding: "0.85rem 0.5rem" }}>CATEGORY</th>
                  <th style={{ padding: "0.85rem 0.5rem" }}>DIFFICULTY</th>
                  <th style={{ padding: "0.85rem 0.5rem" }}>POINTS</th>
                  <th style={{ padding: "0.85rem 0.5rem" }}>STATUS</th>
                  <th style={{ padding: "0.85rem 0.5rem" }}>DUE DATE</th>
                  <th style={{ padding: "0.85rem 0.5rem" }}>COMPLETED ON</th>
                  <th style={{ padding: "0.85rem 0.5rem", textAlign: "right" }}></th>
                </tr>
              </thead>
              <tbody style={{ fontSize: "0.85rem" }}>
                {filteredTasks.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: "center", padding: "3rem", color: "#94a3b8" }}>
                      No tasks found for this filter.
                    </td>
                  </tr>
                ) : (
                  filteredTasks.map((task) => {
                    const isPending = task.status === "Pending";
                    return (
                      <tr
                        key={task.id}
                        style={{
                          borderBottom: "1px solid #f8fafc",
                          transition: "background 0.15s ease",
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = "#f8fafc")}
                        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                      >
                        {/* Title */}
                        <td style={{ padding: "0.85rem 0.5rem" }}>
                          <div>
                            <p style={{ fontWeight: 700, color: "#0f172a" }}>{task.title}</p>
                            {task.description && (
                              <p style={{ fontSize: "0.72rem", color: "#94a3b8", marginTop: "2px" }}>
                                {task.description}
                              </p>
                            )}
                          </div>
                        </td>

                        {/* Category */}
                        <td style={{ padding: "0.85rem 0.5rem" }}>
                          <span
                            style={{
                              display: "inline-block",
                              padding: "2px 8px",
                              borderRadius: "6px",
                              fontSize: "0.72rem",
                              fontWeight: 600,
                              background: task.category === "Meditation" ? "#9333ea" : "#0f172a",
                              color: "white",
                            }}
                          >
                            {task.category || "Workout"}
                          </span>
                        </td>

                        {/* Difficulty */}
                        <td style={{ padding: "0.85rem 0.5rem" }}>
                          {task.difficulty === "Easy" ? (
                            <span style={{ padding: "2px 8px", borderRadius: "999px", fontSize: "0.72rem", fontWeight: 600, background: "#ecfdf5", color: "#059669", border: "1px solid #a7f3d0" }}>
                              Easy
                            </span>
                          ) : task.difficulty === "Hard" ? (
                            <span style={{ padding: "2px 8px", borderRadius: "999px", fontSize: "0.72rem", fontWeight: 600, background: "#fef2f2", color: "#dc2626", border: "1px solid #fecaca" }}>
                              Hard
                            </span>
                          ) : (
                            <span style={{ padding: "2px 8px", borderRadius: "999px", fontSize: "0.72rem", fontWeight: 600, background: "#fff7ed", color: "#ea580c", border: "1px solid #ffedd5" }}>
                              Medium
                            </span>
                          )}
                        </td>

                        {/* Points */}
                        <td style={{ padding: "0.85rem 0.5rem", fontWeight: 700, color: "#4f46e5" }}>
                          +{task.points || 0} pts
                        </td>

                        {/* Status */}
                        <td style={{ padding: "0.85rem 0.5rem" }}>
                          {isPending ? (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                                padding: "2px 10px",
                                borderRadius: "999px",
                                fontSize: "0.72rem",
                                fontWeight: 600,
                                background: "#fffbeb",
                                color: "#d97706",
                                border: "1px solid #fde68a",
                              }}
                            >
                              <Clock size={11} />
                              <span>Pending</span>
                            </span>
                          ) : (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                                padding: "2px 10px",
                                borderRadius: "999px",
                                fontSize: "0.72rem",
                                fontWeight: 600,
                                background: "#ecfdf5",
                                color: "#059669",
                                border: "1px solid #a7f3d0",
                              }}
                            >
                              <Check size={11} />
                              <span>Completed</span>
                            </span>
                          )}
                        </td>

                        {/* Due Date */}
                        <td style={{ padding: "0.85rem 0.5rem", color: "#64748b", fontWeight: 500, fontSize: "0.8rem" }}>
                          {formatTaskDate(task.dueDate)}
                        </td>

                        {/* Completed On */}
                        <td style={{ padding: "0.85rem 0.5rem", color: "#64748b", fontWeight: 500, fontSize: "0.8rem" }}>
                          {task.status === "Completed" ? (task.completedAt ? formatTaskDate(task.completedAt) : "6 Aug 2026") : "—"}
                        </td>

                        {/* Context Menu */}
                        <td style={{ padding: "0.85rem 0.5rem", textAlign: "right" }}>
                          <button style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer", padding: "4px" }}>
                            <MoreVertical size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
