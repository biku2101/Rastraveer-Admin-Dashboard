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
import { getGoalBadgeClass, formatDate } from "@/lib/utils";
import {
  ArrowLeft,
  Flame,
  CheckCircle2,
  Clock,
  Target,
  Activity,
  Sliders,
  Award,
  Check,
  AlertCircle,
  FileQuestion,
  TrendingUp,
  Plus,
  X,
  Sparkles,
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
          selectedGoal: profile?.selectedGoal || "General Fitness",
          selectedLifestyle: profile?.selectedLifestyle,
          selectedPlan: profile?.selectedPlan,
          selectedWorkout: profile?.selectedWorkout,
          totalSteps: profile?.totalSteps || 0,
          hasDisease: profile?.hasDisease,
        });

        // Set Activity Settings if available
        if (activitySnap.exists()) {
          setActivitySettings(activitySnap.data() as ActivitySettingDocument);
        } else {
          setActivitySettings(null);
        }

        // Set Assigned Tasks
        const taskList: AssignedTaskDocument[] = [];
        tasksSnap.forEach((taskDoc) => {
          const t = taskDoc.data() as AssignedTaskDocument;
          const cleanTitle = t.title ? t.title.replace(/^"(.*)"$/, "$1") : "Untitled Task";
          const cleanDesc = t.description ? t.description.replace(/^"(.*)"$/, "$1") : "";
          const cleanDiff = t.difficulty ? t.difficulty.replace(/^"(.*)"$/, "$1") : "Medium";
          const cleanCat = t.category ? t.category.replace(/^"(.*)"$/, "$1") : "General";

          taskList.push({
            ...t,
            id: taskDoc.id,
            title: cleanTitle,
            description: cleanDesc,
            difficulty: cleanDiff,
            category: cleanCat,
          });
        });

        // Sort tasks by dueDate descending (most recent first)
        taskList.sort((a, b) => {
          const aTime = a.dueDate?.toMillis ? a.dueDate.toMillis() : 0;
          const bTime = b.dueDate?.toMillis ? b.dueDate.toMillis() : 0;
          return bTime - aTime;
        });

        setTasks(taskList);
      } catch (err: unknown) {
        console.error("Error fetching user activity details:", err);
        setError("Failed to load user activity data from Firestore.");
      } finally {
        setLoading(false);
      }
    };

    fetchAllUserData();
  }, [uid]);

  // Calculate Engagement Metrics
  const metrics = useMemo(() => {
    const totalAssigned = tasks.length;
    const totalCompleted = tasks.filter((t) => t.status === "Completed").length;
    const totalPending = tasks.filter((t) => t.status === "Pending").length;
    const completionRate = totalAssigned > 0 ? Math.round((totalCompleted / totalAssigned) * 100) : 0;
    const totalPointsEarned = tasks
      .filter((t) => t.status === "Completed")
      .reduce((acc, t) => acc + (t.points || 0), 0);

    return {
      totalAssigned,
      totalCompleted,
      totalPending,
      completionRate,
      totalPointsEarned,
    };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    if (taskFilter === "All") return tasks;
    return tasks.filter((t) => t.status === taskFilter);
  }, [tasks, taskFilter]);

  const formatTimestamp = (ts?: Timestamp | null): string => {
    if (!ts || !ts.toDate) return "—";
    return ts.toDate().toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const getDifficultyBadge = (difficulty: string) => {
    const d = difficulty.toLowerCase();
    if (d === "easy") {
      return "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30";
    }
    if (d === "hard" || d === "advanced") {
      return "bg-rose-500/15 text-rose-400 border border-rose-500/30";
    }
    return "bg-amber-500/15 text-amber-400 border border-amber-500/30";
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

      const newTaskData: Omit<AssignedTaskDocument, "id"> & { createdBy: string } = {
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
        createdBy: "Somesh Sinha",
      };

      const docRef = await addDoc(collection(db, "assigned_tasks"), newTaskData);

      const createdTask: AssignedTaskDocument = {
        ...newTaskData,
        id: docRef.id,
      };

      // Optimistically prepend to tasks list so metrics & table update immediately
      setTasks((prev) => [createdTask, ...prev]);

      // Reset form & close modal
      setTaskForm({
        title: "",
        category: "Workout",
        difficulty: "Medium",
        points: 50,
        dueDate: defaultDueDate(),
        description: "",
      });
      setIsTaskModalOpen(false);
      setSuccessToast(`Task "${createdTask.title}" successfully assigned!`);
      setTimeout(() => setSuccessToast(null), 4000);
    } catch (err: unknown) {
      console.error("Failed to assign task:", err);
      setTaskError("Failed to save task in database. Please check Firestore permissions.");
    } finally {
      setSubmittingTask(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "60vh", gap: "1rem" }}>
          <div
            style={{
              width: "36px",
              height: "36px",
              border: "3px solid rgba(99, 102, 241, 0.2)",
              borderTopColor: "var(--accent-primary)",
              borderRadius: "50%",
              animation: "spin 0.8s linear infinite",
            }}
          />
          <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", letterSpacing: "0.05em" }}>
            Loading Activity & Engagement Data...
          </p>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !user) {
    return (
      <DashboardLayout>
        <button onClick={() => router.push("/users")} className="btn-ghost" style={{ marginBottom: "1.5rem" }}>
          <ArrowLeft size={15} />
          Back to Users
        </button>
        <div className="glow-card" style={{ padding: "2.5rem", textAlign: "center" }}>
          <AlertCircle size={36} color="#f87171" style={{ margin: "0 auto 1rem" }} />
          <h2 style={{ fontSize: "1.25rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "0.5rem" }}>
            {error || "User Not Found"}
          </h2>
          <p style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>
            The requested user could not be loaded from Firestore.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      {/* Success Toast */}
      {successToast && (
        <div
          style={{
            position: "fixed",
            bottom: "2rem",
            right: "2rem",
            zIndex: 100,
            background: "#10b981",
            color: "white",
            padding: "0.85rem 1.25rem",
            borderRadius: "12px",
            boxShadow: "0 10px 25px -5px rgba(16, 185, 129, 0.4)",
            display: "flex",
            alignItems: "center",
            gap: "0.6rem",
            fontSize: "0.875rem",
            fontWeight: 600,
            animation: "slideUp 0.3s ease-out",
          }}
        >
          <Check size={18} />
          <span>{successToast}</span>
        </div>
      )}

      {/* Top Navigation & Action Bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
        <button
          onClick={() => router.push("/users")}
          className="btn-ghost"
          style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.875rem", padding: "0.5rem 1rem" }}
        >
          <ArrowLeft size={16} />
          Back to Users
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <span className="text-xs px-2.5 py-1.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700 font-mono">
            UID: {user.uid}
          </span>
          <button
            id="assign-task-btn"
            onClick={() => {
              setTaskError(null);
              setIsTaskModalOpen(true);
            }}
            className="btn-primary"
            style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.55rem 1.1rem", fontSize: "0.875rem" }}
          >
            <Plus size={16} />
            Assign New Task
          </button>
        </div>
      </div>

      {/* User Header Profile Card */}
      <div
        className="glow-card"
        style={{
          padding: "1.75rem",
          marginBottom: "1.5rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1.5rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "1.25rem" }}>
          <div
            style={{
              width: "64px",
              height: "64px",
              borderRadius: "16px",
              background: "linear-gradient(135deg, #6366f1, #3b82f6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "1.4rem",
              fontWeight: 700,
              color: "white",
              boxShadow: "0 4px 14px rgba(99,102,241,0.3)",
              flexShrink: 0,
            }}
          >
            {user.displayName.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
              <h1
                style={{
                  fontFamily: "var(--font-space), system-ui, sans-serif",
                  fontSize: "1.5rem",
                  fontWeight: 700,
                  color: "var(--text-primary)",
                  lineHeight: 1.2,
                }}
              >
                {user.displayName}
              </h1>
              <span className={user.accountStatus === "blocked" ? "chip-blocked" : "chip-active"}>
                {user.accountStatus === "blocked" ? "Blocked" : "Active User"}
              </span>
              <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${getGoalBadgeClass(user.selectedGoal)}`}>
                {user.selectedGoal}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginTop: "0.5rem", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
              <span>📞 {user.phone}</span>
              <span>•</span>
              <span>📅 Joined: {user.createdAt ? formatDate(user.createdAt) : "—"}</span>
              <span>•</span>
              <span>🩸 Blood Group: {user.bloodGroup || "—"}</span>
            </div>
          </div>
        </div>

        {/* Activity Summary Pill */}
        {activitySettings && (
          <div
            style={{
              background: "rgba(99, 102, 241, 0.06)",
              border: "1px solid rgba(99, 102, 241, 0.2)",
              borderRadius: "12px",
              padding: "0.75rem 1.25rem",
              display: "flex",
              alignItems: "center",
              gap: "1.25rem",
            }}
          >
            <div>
              <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Daily Goal
              </p>
              <p style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--accent-primary)" }}>
                {activitySettings.dailyGoal ? activitySettings.dailyGoal.toLocaleString() : "—"} {activitySettings.unit || "KM"}
              </p>
            </div>
            <div style={{ height: "30px", width: "1px", background: "var(--border-subtle)" }} />
            <div>
              <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                High Accuracy
              </p>
              <p style={{ fontSize: "0.9rem", fontWeight: 600, color: activitySettings.highAccuracy ? "#4ade80" : "var(--text-secondary)" }}>
                {activitySettings.highAccuracy ? "Enabled" : "Off"}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Engagement Metrics Row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1.25rem", marginBottom: "1.5rem" }}>
        {/* Total Tasks */}
        <div className="metric-card blue">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.75rem" }}>
            <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)", fontWeight: 500 }}>Tasks Assigned</span>
            <div style={{ width: "32px", height: "32px", borderRadius: "8px", background: "rgba(99,102,241,0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Target size={17} color="#6366f1" />
            </div>
          </div>
          <p style={{ fontSize: "2rem", fontWeight: 800, color: "var(--text-primary)", fontFamily: "var(--font-space), system-ui, sans-serif" }}>
            {metrics.totalAssigned}
          </p>
          <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
            {metrics.totalPending} pending task{metrics.totalPending !== 1 ? "s" : ""}
          </p>
        </div>

        {/* Completed Tasks */}
        <div className="metric-card green">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.75rem" }}>
            <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)", fontWeight: 500 }}>Tasks Completed</span>
            <div style={{ width: "32px", height: "32px", borderRadius: "8px", background: "rgba(34,197,94,0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <CheckCircle2 size={17} color="#22c55e" />
            </div>
          </div>
          <p style={{ fontSize: "2rem", fontWeight: 800, color: "#22c55e", fontFamily: "var(--font-space), system-ui, sans-serif" }}>
            {metrics.totalCompleted}
          </p>
          <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
            Out of {metrics.totalAssigned} total tasks
          </p>
        </div>

        {/* Completion Rate */}
        <div className="metric-card orange">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.75rem" }}>
            <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)", fontWeight: 500 }}>Completion Rate</span>
            <div style={{ width: "32px", height: "32px", borderRadius: "8px", background: "rgba(249,115,22,0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <TrendingUp size={17} color="#f97316" />
            </div>
          </div>
          <p style={{ fontSize: "2rem", fontWeight: 800, color: "var(--text-primary)", fontFamily: "var(--font-space), system-ui, sans-serif" }}>
            {metrics.completionRate}%
          </p>
          <div style={{ width: "100%", background: "rgba(255,255,255,0.08)", height: "5px", borderRadius: "3px", marginTop: "0.5rem", overflow: "hidden" }}>
            <div
              style={{
                width: `${metrics.completionRate}%`,
                height: "100%",
                background: "linear-gradient(90deg, #f97316, #22c55e)",
                borderRadius: "3px",
              }}
            />
          </div>
        </div>

        {/* Points Earned */}
        <div className="metric-card purple">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.75rem" }}>
            <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)", fontWeight: 500 }}>Points Earned</span>
            <div style={{ width: "32px", height: "32px", borderRadius: "8px", background: "rgba(168,85,247,0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Award size={17} color="#a855f7" />
            </div>
          </div>
          <p style={{ fontSize: "2rem", fontWeight: 800, color: "var(--text-primary)", fontFamily: "var(--font-space), system-ui, sans-serif" }}>
            {metrics.totalPointsEarned}
          </p>
          <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
            From completed workout tasks
          </p>
        </div>
      </div>

      {/* Grid: Activity Settings & Tracking Info */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "1.5rem", marginBottom: "1.5rem" }}>
        {/* Activity Settings Card */}
        <div className="glow-card" style={{ padding: "1.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1.25rem" }}>
            <Sliders size={18} color="var(--accent-primary)" />
            <h3 style={{ fontFamily: "var(--font-space), system-ui, sans-serif", fontSize: "1.1rem", fontWeight: 700, color: "var(--text-primary)" }}>
              User Tracking & Activity Configuration
            </h3>
          </div>

          {activitySettings ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
              {/* Auto Tracking */}
              <div style={{ background: "var(--bg-base)", padding: "1rem", borderRadius: "12px", border: "1px solid var(--border-subtle)" }}>
                <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: "0.25rem" }}>Auto Tracking</p>
                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <span className={`inline-block w-2.5 h-2.5 rounded-full ${activitySettings.autoTracking ? "bg-green-400" : "bg-slate-500"}`} />
                  <span style={{ fontSize: "0.95rem", fontWeight: 600, color: "var(--text-primary)" }}>
                    {activitySettings.autoTracking ? "Enabled" : "Disabled"}
                  </span>
                </div>
              </div>

              {/* Background Tracking */}
              <div style={{ background: "var(--bg-base)", padding: "1rem", borderRadius: "12px", border: "1px solid var(--border-subtle)" }}>
                <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: "0.25rem" }}>Background Tracking</p>
                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <span className={`inline-block w-2.5 h-2.5 rounded-full ${activitySettings.backgroundTracking ? "bg-green-400" : "bg-slate-500"}`} />
                  <span style={{ fontSize: "0.95rem", fontWeight: 600, color: "var(--text-primary)" }}>
                    {activitySettings.backgroundTracking ? "Enabled" : "Disabled"}
                  </span>
                </div>
              </div>

              {/* High Accuracy */}
              <div style={{ background: "var(--bg-base)", padding: "1rem", borderRadius: "12px", border: "1px solid var(--border-subtle)" }}>
                <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: "0.25rem" }}>High Accuracy GPS</p>
                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <span className={`inline-block w-2.5 h-2.5 rounded-full ${activitySettings.highAccuracy ? "bg-indigo-400" : "bg-slate-500"}`} />
                  <span style={{ fontSize: "0.95rem", fontWeight: 600, color: "var(--text-primary)" }}>
                    {activitySettings.highAccuracy ? "High Precision" : "Standard"}
                  </span>
                </div>
              </div>

              {/* Reminders */}
              <div style={{ background: "var(--bg-base)", padding: "1rem", borderRadius: "12px", border: "1px solid var(--border-subtle)" }}>
                <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: "0.25rem" }}>Activity Reminders</p>
                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <span className={`inline-block w-2.5 h-2.5 rounded-full ${activitySettings.reminders ? "bg-amber-400" : "bg-slate-500"}`} />
                  <span style={{ fontSize: "0.95rem", fontWeight: 600, color: "var(--text-primary)" }}>
                    {activitySettings.reminders ? "Active" : "Muted"}
                  </span>
                </div>
              </div>

              {/* Daily Target */}
              <div style={{ background: "var(--bg-base)", padding: "1rem", borderRadius: "12px", border: "1px solid var(--border-subtle)" }}>
                <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: "0.25rem" }}>Target Goal</p>
                <p style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--accent-primary)" }}>
                  {activitySettings.dailyGoal} {activitySettings.unit || "KM"}
                </p>
              </div>

              {/* Last Synced */}
              <div style={{ background: "var(--bg-base)", padding: "1rem", borderRadius: "12px", border: "1px solid var(--border-subtle)" }}>
                <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: "0.25rem" }}>Settings Last Synced</p>
                <p style={{ fontSize: "0.85rem", fontWeight: 500, color: "var(--text-secondary)" }}>
                  {activitySettings.updatedAt ? formatDate(activitySettings.updatedAt) : "—"}
                </p>
              </div>
            </div>
          ) : (
            <div style={{ background: "var(--bg-base)", padding: "2rem", borderRadius: "12px", textAlign: "center", border: "1px solid var(--border-subtle)" }}>
              <FileQuestion size={28} color="var(--text-muted)" style={{ margin: "0 auto 0.5rem" }} />
              <p style={{ fontSize: "0.9rem", color: "var(--text-primary)", fontWeight: 600 }}>No Activity Settings Found</p>
              <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
                This user has not yet configured tracking preferences in the mobile app.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Section: Assigned Tasks History & Task Assignment */}
      <div className="glow-card" style={{ padding: "1.5rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem", flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <h3 style={{ fontFamily: "var(--font-space), system-ui, sans-serif", fontSize: "1.15rem", fontWeight: 700, color: "var(--text-primary)" }}>
              Assigned Tasks & Challenge Progress
            </h3>
            <p style={{ color: "var(--text-muted)", fontSize: "0.8rem", marginTop: "0.2rem" }}>
              {tasks.length} total tasks recorded for this user
            </p>
          </div>

          {/* Filter Chips & Assign Button */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <div style={{ display: "flex", gap: "0.4rem" }}>
              {(["All", "Pending", "Completed"] as const).map((filterOpt) => (
                <button
                  key={filterOpt}
                  onClick={() => setTaskFilter(filterOpt)}
                  className={`tab-btn ${taskFilter === filterOpt ? "active" : ""}`}
                  style={{ fontSize: "0.75rem", padding: "0.35rem 0.85rem" }}
                >
                  {filterOpt}
                </button>
              ))}
            </div>
            <button
              onClick={() => {
                setTaskError(null);
                setIsTaskModalOpen(true);
              }}
              className="btn-ghost"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.4rem",
                fontSize: "0.78rem",
                padding: "0.35rem 0.85rem",
                background: "rgba(99, 102, 241, 0.08)",
                color: "var(--accent-primary)",
                border: "1px solid rgba(99, 102, 241, 0.25)",
                borderRadius: "8px",
              }}
            >
              <Plus size={14} />
              + Add Task
            </button>
          </div>
        </div>

        {filteredTasks.length === 0 ? (
          <div style={{ textAlign: "center", padding: "3rem 1rem", background: "var(--bg-base)", borderRadius: "12px", border: "1px solid var(--border-subtle)" }}>
            <Target size={32} color="var(--text-muted)" style={{ margin: "0 auto 0.75rem" }} />
            <p style={{ fontSize: "0.95rem", fontWeight: 600, color: "var(--text-primary)" }}>
              {tasks.length === 0 ? "No Tasks Assigned Yet" : `No ${taskFilter} tasks found`}
            </p>
            <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "0.25rem", marginBottom: "1rem" }}>
              {tasks.length === 0
                ? "This user does not have any tasks assigned from the admin portal yet."
                : `Try switching the filter tab above to view all tasks.`}
            </p>
            {tasks.length === 0 && (
              <button
                onClick={() => {
                  setTaskError(null);
                  setIsTaskModalOpen(true);
                }}
                className="btn-primary"
                style={{ fontSize: "0.85rem", padding: "0.5rem 1rem" }}
              >
                <Plus size={15} />
                Assign First Task
              </button>
            )}
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Task Title</th>
                  <th>Category</th>
                  <th>Difficulty</th>
                  <th>Points</th>
                  <th>Status</th>
                  <th>Due Date</th>
                  <th>Completed On</th>
                </tr>
              </thead>
              <tbody>
                {filteredTasks.map((task) => {
                  const isCompleted = task.status === "Completed";
                  return (
                    <tr key={task.id || task.title}>
                      <td>
                        <div>
                          <p style={{ fontWeight: 600, color: "var(--text-primary)" }}>{task.title}</p>
                          {task.description && (
                            <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", maxWidth: "340px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {task.description}
                            </p>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className="text-xs px-2.5 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700 font-medium">
                          {task.category || "Workout"}
                        </span>
                      </td>
                      <td>
                        <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${getDifficultyBadge(task.difficulty)}`}>
                          {task.difficulty || "Medium"}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontWeight: 700, color: "var(--accent-primary)", fontSize: "0.85rem" }}>
                          +{task.points || 0} pts
                        </span>
                      </td>
                      <td>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.3rem",
                            fontSize: "0.75rem",
                            padding: "0.25rem 0.65rem",
                            borderRadius: "999px",
                            fontWeight: 600,
                            ...(isCompleted
                              ? {
                                  background: "rgba(34,197,94,0.15)",
                                  color: "#4ade80",
                                  border: "1px solid rgba(34,197,94,0.3)",
                                }
                              : {
                                  background: "rgba(234,179,8,0.15)",
                                  color: "#facc15",
                                  border: "1px solid rgba(234,179,8,0.3)",
                                }),
                          }}
                        >
                          {isCompleted ? <Check size={12} /> : <Clock size={12} />}
                          {task.status}
                        </span>
                      </td>
                      <td style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                        {formatTimestamp(task.dueDate)}
                      </td>
                      <td style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                        {task.completedAt ? formatTimestamp(task.completedAt) : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Task Assignment Modal */}
      {isTaskModalOpen && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ maxWidth: "540px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <div
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "10px",
                    background: "rgba(99,102,241,0.15)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Sparkles size={18} color="var(--accent-primary)" />
                </div>
                <div>
                  <h3
                    style={{
                      fontFamily: "var(--font-space), system-ui, sans-serif",
                      fontWeight: 700,
                      color: "var(--text-primary)",
                      fontSize: "1.2rem",
                    }}
                  >
                    Assign Task to User
                  </h3>
                  <p style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                    Recipient: <strong style={{ color: "var(--text-secondary)" }}>{user.displayName}</strong>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsTaskModalOpen(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", padding: "0.25rem" }}
              >
                <X size={20} />
              </button>
            </div>

            {taskError && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.6rem",
                  background: "rgba(239, 68, 68, 0.1)",
                  border: "1px solid rgba(239, 68, 68, 0.3)",
                  borderRadius: "10px",
                  padding: "0.75rem 1rem",
                  marginBottom: "1.25rem",
                  color: "#f87171",
                  fontSize: "0.85rem",
                }}
              >
                <AlertCircle size={18} color="#f87171" className="shrink-0" />
                <span>{taskError}</span>
              </div>
            )}

            <form onSubmit={handleCreateTask} style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
              {/* Task Title */}
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 500, color: "var(--text-secondary)", marginBottom: "0.4rem" }}>
                  Task Title *
                </label>
                <input
                  id="task-title"
                  className="input-field"
                  placeholder="e.g. Drink 3L Water, 5KM Morning Jog, 50 Pushups"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  required
                />
              </div>

              {/* Category & Difficulty Row */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 500, color: "var(--text-secondary)", marginBottom: "0.4rem" }}>
                    Category
                  </label>
                  <select
                    id="task-category"
                    className="select-field"
                    style={{ width: "100%" }}
                    value={taskForm.category}
                    onChange={(e) => setTaskForm({ ...taskForm, category: e.target.value })}
                  >
                    <option value="Workout">Workout</option>
                    <option value="Nutrition">Nutrition</option>
                    <option value="Cardio">Cardio</option>
                    <option value="Flexibility">Flexibility</option>
                    <option value="Recovery">Recovery</option>
                    <option value="General">General</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 500, color: "var(--text-secondary)", marginBottom: "0.4rem" }}>
                    Difficulty
                  </label>
                  <select
                    id="task-difficulty"
                    className="select-field"
                    style={{ width: "100%" }}
                    value={taskForm.difficulty}
                    onChange={(e) => setTaskForm({ ...taskForm, difficulty: e.target.value })}
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
              </div>

              {/* Points & Due Date Row */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 500, color: "var(--text-secondary)", marginBottom: "0.4rem" }}>
                    Points Reward
                  </label>
                  <input
                    id="task-points"
                    type="number"
                    min="1"
                    className="input-field"
                    placeholder="50"
                    value={taskForm.points}
                    onChange={(e) => setTaskForm({ ...taskForm, points: Number(e.target.value) })}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 500, color: "var(--text-secondary)", marginBottom: "0.4rem" }}>
                    Due Date
                  </label>
                  <input
                    id="task-due-date"
                    type="date"
                    className="input-field"
                    value={taskForm.dueDate}
                    onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                    required
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 500, color: "var(--text-secondary)", marginBottom: "0.4rem" }}>
                  Description / Instructions (Optional)
                </label>
                <textarea
                  id="task-description"
                  className="input-field"
                  rows={3}
                  placeholder="Provide specific guidelines or notes for the user to complete this task..."
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                  style={{ resize: "vertical" }}
                />
              </div>

              {/* Modal Buttons */}
              <div style={{ display: "flex", gap: "0.75rem", marginTop: "1rem" }}>
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ flex: 1, justifyContent: "center" }}
                  onClick={() => setIsTaskModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  id="submit-task-btn"
                  type="submit"
                  disabled={submittingTask}
                  className="btn-primary"
                  style={{ flex: 1.5, justifyContent: "center", opacity: submittingTask ? 0.7 : 1 }}
                >
                  {submittingTask ? (
                    <>
                      <span
                        style={{
                          width: "16px",
                          height: "16px",
                          border: "2px solid rgba(255,255,255,0.3)",
                          borderTopColor: "white",
                          borderRadius: "50%",
                          animation: "spin 0.6s linear infinite",
                          display: "inline-block",
                          marginRight: "0.5rem",
                        }}
                      />
                      Assigning Task...
                    </>
                  ) : (
                    <>
                      <Plus size={16} />
                      Assign Task
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </DashboardLayout>
  );
}
