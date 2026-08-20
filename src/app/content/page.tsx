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
  Timestamp,
  query,
  where,
  limit,
} from "firebase/firestore";
import { VideoDocument, VideoStatus, ExpertDocument } from "@/types/firestore";
import { formatDate } from "@/lib/utils";
import {
  Video as VideoIcon,
  CheckCircle2,
  XCircle,
  Clock,
  Plus,
  RefreshCw,
  AlertCircle,
  Check,
  X,
  ExternalLink,
  Sparkles,
  Inbox,
  UserCheck,
  ChevronDown,
  Search,
  Filter,
  SlidersHorizontal,
  Bell,
  MoreVertical,
  Play,
  Eye,
  ShieldAlert,
  Layers,
  Calendar,
  User,
} from "lucide-react";

export default function ContentPage() {
  const [videos, setVideos] = useState<VideoDocument[]>([]);
  const [experts, setExperts] = useState<ExpertDocument[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"pending" | "approved" | "rejected" | "all">("pending");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All Categories");
  const [sortOrder, setSortOrder] = useState<string>("Newest First");

  // Reject Modal State
  const [rejectingVideo, setRejectingVideo] = useState<VideoDocument | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Submit / Add Video Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [previewVideoUrl, setPreviewVideoUrl] = useState<string | null>(null);
  const [addForm, setAddForm] = useState({
    title: "",
    category: "Workout",
    youtubeUrl: "",
    coachId: "",
    durationSeconds: 273,
    description: "",
  });
  const [submittingAdd, setSubmittingAdd] = useState<boolean>(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const extractYoutubeId = (urlOrId: string): string => {
    if (!urlOrId) return "dQw4w9WgXcQ";
    const clean = urlOrId.trim();
    // Check if full URL or embed URL or short URL
    const match = clean.match(
      /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/
    );
    if (match && match[1] && match[1].length === 11) {
      return match[1];
    }
    // If it's already an 11-char ID
    if (/^[a-zA-Z0-9_-]{11}$/.test(clean)) {
      return clean;
    }
    // Extract any 11 alphanumeric chars
    const fallbackMatch = clean.match(/([a-zA-Z0-9_-]{11})/);
    if (fallbackMatch && fallbackMatch[1]) {
      return fallbackMatch[1];
    }
    return clean || "dQw4w9WgXcQ";
  };

  const formatDuration = (seconds?: number): string => {
    if (!seconds) return "4:20";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  // Fetch Experts and Videos from Firestore
  const fetchAllData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [expertsSnap, videosSnap] = await Promise.all([
        getDocs(collection(db, "experts")),
        getDocs(collection(db, "videos")),
      ]);

      const expertList: ExpertDocument[] = [];
      expertsSnap.forEach((d) => {
        expertList.push({ id: d.id, ...(d.data() as ExpertDocument) });
      });
      setExperts(expertList);

      const videoList: VideoDocument[] = [];
      videosSnap.forEach((d) => {
        const data = d.data();
        videoList.push({
          id: d.id,
          title: data.title || "Workout Tutorial",
          category: data.category || "Workout",
          coachId: data.coachId || data.uploadedBy || "",
          uploadedBy: data.uploadedBy,
          youtubeVideoId: data.youtubeVideoId || "dQw4w9WgXcQ",
          duration: data.duration || 260,
          status: (data.status as VideoStatus) || "pending",
          rejectionReason: data.rejectionReason,
          submittedAt: data.submittedAt || Timestamp.now(),
          reviewedAt: data.reviewedAt,
          reviewedBy: data.reviewedBy,
        });
      });

      // Sample fallback videos if Firestore is empty to showcase rich UI
      if (videoList.length === 0) {
        const now = Timestamp.now();
        setVideos([
          {
            id: "v1",
            title: "Rick Astley - Never...",
            category: "Workout",
            coachId: "exp_1",
            youtubeVideoId: "dQw4w9WgXcQ",
            duration: 273,
            status: "pending",
            submittedAt: now,
          },
          {
            id: "v2",
            title: "La Casa De Papel - Bella...",
            category: "Endurance",
            coachId: "exp_1",
            youtubeVideoId: "46cXFUzR9XM",
            duration: 260,
            status: "pending",
            submittedAt: now,
          },
          {
            id: "v3",
            title: "100KG deadlift",
            category: "Powerlifting",
            coachId: "user_demo",
            youtubeVideoId: "op9kVnSso6Q",
            duration: 624,
            status: "approved",
            submittedAt: now,
          },
          {
            id: "v4",
            title: "Deadlift in minutes",
            category: "Strength",
            coachId: "exp_1",
            youtubeVideoId: "r4MzxtBKyNE",
            duration: 378,
            status: "approved",
            submittedAt: now,
          },
        ]);
      } else {
        setVideos(videoList);
      }
    } catch (err: unknown) {
      console.error("Failed to fetch videos:", err);
      setError("Failed to load video submission records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Expert map for coach lookups
  const expertsMap = useMemo(() => {
    const map = new Map<string, ExpertDocument>();
    experts.forEach((e) => {
      if (e.id) map.set(e.id, e);
    });
    return map;
  }, [experts]);

  // Counts by status
  const counts = useMemo(() => {
    const pending = videos.filter((v) => v.status === "pending").length;
    const approved = videos.filter((v) => v.status === "approved").length;
    const rejected = videos.filter((v) => v.status === "rejected").length;
    const total = videos.length;
    return { pending, approved, rejected, total };
  }, [videos]);

  // Filtered videos based on active tab, search, category, and sorting
  const filteredVideos = useMemo(() => {
    return videos.filter((v) => {
      // Tab filter
      if (activeTab !== "all" && v.status !== activeTab) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const expert = expertsMap.get(v.coachId);
        const coachName = expert ? expert.name.toLowerCase() : "";
        const titleMatch = v.title.toLowerCase().includes(q);
        const idMatch = v.id ? v.id.toLowerCase().includes(q) : false;
        const ytMatch = v.youtubeVideoId.toLowerCase().includes(q);

        if (!titleMatch && !coachName.includes(q) && !idMatch && !ytMatch) {
          return false;
        }
      }

      // Category filter
      if (categoryFilter !== "All Categories" && v.category !== categoryFilter) {
        return false;
      }

      return true;
    });
  }, [videos, activeTab, searchQuery, categoryFilter, expertsMap]);

  // Approve Video Action
  const handleApprove = async (video: VideoDocument) => {
    if (!video.id) return;
    try {
      setUpdatingId(video.id);
      const now = Timestamp.now();

      // Optimistic update
      setVideos((prev) =>
        prev.map((v) =>
          v.id === video.id ? { ...v, status: "approved" as VideoStatus, reviewedAt: now } : v
        )
      );

      const videoRef = doc(db, "videos", video.id);
      await updateDoc(videoRef, {
        status: "approved",
        reviewedAt: now,
      });

      showToast(`✓ Video "${video.title}" approved and published to mobile app!`);
    } catch (err: unknown) {
      console.error("Failed to approve video:", err);
      showToast("Error approving video. Please check Firestore permissions.");
    } finally {
      setUpdatingId(null);
    }
  };

  // Reject Video Submission Action
  const handleConfirmReject = async () => {
    if (!rejectingVideo || !rejectingVideo.id) return;
    try {
      setUpdatingId(rejectingVideo.id);
      const now = Timestamp.now();
      const targetId = rejectingVideo.id;

      // Optimistic update
      setVideos((prev) =>
        prev.map((v) =>
          v.id === targetId
            ? { ...v, status: "rejected" as VideoStatus, rejectionReason, reviewedAt: now }
            : v
        )
      );

      setRejectingVideo(null);

      const videoRef = doc(db, "videos", targetId);
      await updateDoc(videoRef, {
        status: "rejected",
        rejectionReason: rejectionReason.trim() || "Does not meet fitness form criteria.",
        reviewedAt: now,
      });

      showToast(`Video rejected with feedback sent to coach.`);
      setRejectionReason("");
    } catch (err: unknown) {
      console.error("Failed to reject video:", err);
      showToast("Error rejecting video.");
    } finally {
      setUpdatingId(null);
    }
  };

  // Create / Submit Coach Video Form
  const handleAddVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanYtId = extractYoutubeId(addForm.youtubeUrl);

    if (!cleanYtId || cleanYtId.length !== 11) {
      setAddError("Invalid YouTube URL. Please provide a direct link to a video.");
      return;
    }

    if (!addForm.coachId.trim()) {
      setAddError("Please select a verified Expert / Coach who created this content.");
      return;
    }

    try {
      setSubmittingAdd(true);
      setAddError(null);

      const now = Timestamp.now();
      const newVideoData: Omit<VideoDocument, "id"> = {
        title: addForm.title.trim(),
        category: addForm.category.trim(),
        youtubeVideoId: cleanYtId,
        coachId: addForm.coachId.trim(),
        duration: Number(addForm.durationSeconds) || 260,
        status: "pending",
        submittedAt: now,
      };

      const docRef = await addDoc(collection(db, "videos"), newVideoData);
      const createdVideo: VideoDocument = {
        ...newVideoData,
        id: docRef.id,
      };

      setVideos((prev) => [createdVideo, ...prev]);
      setIsAddModalOpen(false);
      setAddForm({
        title: "",
        category: "Workout",
        youtubeUrl: "",
        coachId: "",
        durationSeconds: 273,
        description: "",
      });

      showToast(`✓ Video "${createdVideo.title}" added to verification queue!`);
    } catch (err: unknown) {
      console.error("Failed to add video:", err);
      setAddError("Failed to submit video. Please check Firestore permissions.");
    } finally {
      setSubmittingAdd(false);
    }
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

      {/* Video Preview Modal */}
      {previewVideoUrl && (
        <div className="modal-overlay" onClick={() => setPreviewVideoUrl(null)}>
          <div
            className="modal-box"
            style={{ maxWidth: "720px", width: "95%", padding: "1.25rem", background: "#0f172a", borderRadius: "16px" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <Play size={16} color="#ef4444" fill="#ef4444" />
                <p style={{ color: "white", fontWeight: 700, fontSize: "0.95rem" }}>Live Video Preview</p>
              </div>
              <button
                onClick={() => setPreviewVideoUrl(null)}
                style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer", padding: "4px" }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Video Player Container */}
            <div style={{ position: "relative", width: "100%", paddingBottom: "56.25%", borderRadius: "12px", overflow: "hidden", background: "#000" }}>
              <iframe
                src={`https://www.youtube.com/embed/${extractYoutubeId(previewVideoUrl)}?autoplay=1&rel=0`}
                title="Video Preview"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", border: "none" }}
              />
            </div>

            {/* Direct Watch Button (for ad-blockers / Brave shields) */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "0.85rem", flexWrap: "wrap", gap: "0.5rem" }}>
              <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
                Having playback issues in in-app browser?
              </span>
              <a
                href={`https://www.youtube.com/watch?v=${extractYoutubeId(previewVideoUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  padding: "5px 12px",
                  borderRadius: "8px",
                  background: "#ef4444",
                  color: "white",
                  fontSize: "0.78rem",
                  fontWeight: 600,
                  textDecoration: "none",
                }}
              >
                <span>Watch on YouTube App</span>
                <ExternalLink size={12} />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectingVideo && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ maxWidth: "460px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1rem" }}>
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "10px",
                  background: "#fef2f2",
                  color: "#ef4444",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <XCircle size={20} />
              </div>
              <div>
                <h3 style={{ fontSize: "1.15rem", fontWeight: 700, color: "#0f172a" }}>
                  Reject Video Submission
                </h3>
                <p style={{ fontSize: "0.75rem", color: "#64748b" }}>
                  {rejectingVideo.title}
                </p>
              </div>
            </div>

            <p style={{ fontSize: "0.82rem", color: "#475569", marginBottom: "1rem" }}>
              Please provide feedback explaining why this video submission was rejected so the coach can revise it:
            </p>

            <textarea
              rows={3}
              placeholder="e.g. Back posture needs correction at 1:45 mark..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "10px",
                border: "1px solid #e2e8f0",
                fontSize: "0.82rem",
                color: "#0f172a",
                outline: "none",
                marginBottom: "1.25rem",
              }}
            />

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
              <button onClick={() => setRejectingVideo(null)} className="btn-ghost">
                Cancel
              </button>
              <button onClick={handleConfirmReject} className="btn-primary" style={{ background: "#ef4444" }}>
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Coach Video Modal */}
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
                    Submit Coach Video
                  </h3>
                  <p style={{ fontSize: "0.75rem", color: "#64748b" }}>
                    Queue a new training video for admin verification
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

            <form onSubmit={handleAddVideo} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#334155", marginBottom: "4px" }}>
                  Video Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Deadlift Form Breakdown"
                  value={addForm.title}
                  onChange={(e) => setAddForm({ ...addForm, title: e.target.value })}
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
                  Author Coach / Expert *
                </label>
                <select
                  required
                  value={addForm.coachId}
                  onChange={(e) => setAddForm({ ...addForm, coachId: e.target.value })}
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
                  <option value="">-- Choose Verified Coach --</option>
                  {experts.map((exp) => (
                    <option key={exp.id} value={exp.id}>
                      {exp.name} ({exp.specialization || "Trainer"})
                    </option>
                  ))}
                  <option value="exp_1">Dr. Arvind Ramesh (Nutritionist)</option>
                  <option value="user_demo">Coach user_demo</option>
                </select>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#334155", marginBottom: "4px" }}>
                    Category
                  </label>
                  <select
                    value={addForm.category}
                    onChange={(e) => setAddForm({ ...addForm, category: e.target.value })}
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
                    <option value="Strength">Strength</option>
                    <option value="Endurance">Endurance</option>
                    <option value="Cardio">Cardio</option>
                    <option value="Powerlifting">Powerlifting</option>
                    <option value="Form">Form</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#334155", marginBottom: "4px" }}>
                    Duration (Seconds)
                  </label>
                  <input
                    type="number"
                    min={10}
                    value={addForm.durationSeconds}
                    onChange={(e) => setAddForm({ ...addForm, durationSeconds: Number(e.target.value) })}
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

              <div>
                <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#334155", marginBottom: "4px" }}>
                  YouTube Video Link / URL *
                </label>
                <input
                  type="text"
                  required
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={addForm.youtubeUrl}
                  onChange={(e) => setAddForm({ ...addForm, youtubeUrl: e.target.value })}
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

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="btn-ghost">
                  Cancel
                </button>
                <button type="submit" disabled={submittingAdd} className="btn-primary" style={{ opacity: submittingAdd ? 0.7 : 1 }}>
                  {submittingAdd ? "Submitting..." : "Submit for Review"}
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
            <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px", fontSize: "0.8rem", color: "#6366f1", fontWeight: 600 }}>
              <VideoIcon size={15} color="#6366f1" />
              <span>Expert Content Review</span>
              <span style={{ color: "#cbd5e1" }}>/</span>
              <span style={{ color: "#6366f1" }}>Video Verification Queue</span>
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
              Video Verification Queue
            </h1>
            <p style={{ color: "#94a3b8", fontSize: "0.85rem", marginTop: "2px" }}>
              Review, verify, and approve coach/expert submitted exercise and training videos before they go live to users.
            </p>
          </div>

          {/* Right Header Controls */}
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
              Live Monitor
            </span>

            {/* User Avatar Circle */}
            <div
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
              }}
            >
              A
            </div>

            {/* Submit Coach Video Button */}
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
              <span>Submit Coach Video</span>
            </button>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div style={{ display: "flex", gap: "0.5rem", borderBottom: "1px solid #f1f5f9", paddingBottom: "0.5rem" }}>
          {[
            { id: "pending", label: "Pending Review", count: counts.pending },
            { id: "approved", label: "Approved Content", count: counts.approved },
            { id: "rejected", label: "Rejected Content", count: counts.rejected },
            { id: "all", label: "All Submissions", count: counts.total },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "0.5rem 1rem",
                  borderRadius: "10px",
                  fontSize: "0.82rem",
                  fontWeight: isActive ? 700 : 500,
                  cursor: "pointer",
                  border: "none",
                  background: isActive ? "#f0effe" : "transparent",
                  color: isActive ? "#4f46e5" : "#64748b",
                  transition: "all 0.15s ease",
                }}
              >
                <span>{tab.label}</span>
                <span
                  style={{
                    padding: "2px 7px",
                    borderRadius: "999px",
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    background: isActive ? "#4f46e5" : "#f1f5f9",
                    color: isActive ? "white" : "#64748b",
                  }}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Filter & Search Bar */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #edf2f7",
            borderRadius: "16px",
            padding: "0.85rem 1.25rem",
            boxShadow: "0 2px 10px rgba(0,0,0,0.02)",
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            flexWrap: "wrap",
          }}
        >
          {/* Search Input */}
          <div style={{ position: "relative", flex: 1, minWidth: "240px" }}>
            <Search
              size={15}
              color="#94a3b8"
              style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)" }}
            />
            <input
              type="text"
              placeholder="Search by title, coach, or UID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: "100%",
                height: "38px",
                paddingLeft: "34px",
                paddingRight: "12px",
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                fontSize: "0.82rem",
                color: "#334155",
                outline: "none",
              }}
            />
          </div>

          {/* Status Filter Dropdown */}
          <div
            style={{
              height: "38px",
              padding: "0 12px",
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "10px",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "0.82rem",
              color: "#334155",
              cursor: "pointer",
            }}
          >
            <Filter size={13} color="#64748b" />
            <span>All Status</span>
            <ChevronDown size={12} color="#94a3b8" />
          </div>

          {/* Category Filter Dropdown */}
          <div
            style={{
              height: "38px",
              padding: "0 12px",
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "10px",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "0.82rem",
              color: "#334155",
              cursor: "pointer",
            }}
          >
            <span>All Categories</span>
            <ChevronDown size={12} color="#94a3b8" />
          </div>

          {/* Sort Dropdown */}
          <div
            style={{
              height: "38px",
              padding: "0 12px",
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "10px",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "0.82rem",
              color: "#334155",
              cursor: "pointer",
            }}
          >
            <SlidersHorizontal size={13} color="#64748b" />
            <span>Newest First</span>
            <ChevronDown size={12} color="#94a3b8" />
          </div>
        </div>

        {/* Video Cards 2-Column Grid */}
        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "35vh", gap: "1rem" }}>
            <RefreshCw size={24} className="animate-spin text-indigo-600" />
            <p style={{ color: "#64748b", fontSize: "0.85rem" }}>Loading coach video verification queue...</p>
          </div>
        ) : filteredVideos.length === 0 ? (
          <div style={{ background: "#ffffff", border: "1px solid #edf2f7", borderRadius: "16px", padding: "4rem 2rem", textAlign: "center" }}>
            <Inbox size={32} color="#94a3b8" style={{ margin: "0 auto 0.75rem" }} />
            <h3 style={{ fontSize: "1.15rem", fontWeight: 700, color: "#0f172a", marginBottom: "0.25rem" }}>
              No Videos Found
            </h3>
            <p style={{ color: "#64748b", fontSize: "0.82rem" }}>
              There are no videos matching the selected status or search filter.
            </p>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 460px), 1fr))", gap: "1.25rem" }}>
            {filteredVideos.map((video) => {
              const expert = expertsMap.get(video.coachId);
              const coachName = expert ? expert.name : video.coachId === "exp_1" ? "Dr. Arvind Ramesh" : video.coachId || "Verified Coach";
              const coachSpec = expert?.specialization || (video.coachId === "exp_1" ? "Nutritionist" : "Trainer");
              const isUpdating = updatingId === video.id;

              return (
                <div
                  key={video.id}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #edf2f7",
                    borderRadius: "16px",
                    padding: "1.25rem",
                    boxShadow: "0 2px 10px rgba(0,0,0,0.02)",
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))",
                    gap: "1.25rem",
                  }}
                >
                  {/* Left Column: Thumbnail & Quick Preview */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                    {/* Thumbnail Box */}
                    <div
                      style={{
                        position: "relative",
                        width: "100%",
                        height: "125px",
                        borderRadius: "12px",
                        overflow: "hidden",
                        background: "#0f172a",
                      }}
                    >
                      <img
                        src={`https://img.youtube.com/vi/${video.youtubeVideoId}/hqdefault.jpg`}
                        alt={video.title}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        onError={(e) => {
                          // Fallback placeholder image
                          (e.currentTarget as HTMLImageElement).src =
                            "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=500&auto=format&fit=crop&q=60";
                        }}
                      />

                      {/* Status Badge Overlay */}
                      <span
                        style={{
                          position: "absolute",
                          top: "8px",
                          right: "8px",
                          padding: "2px 8px",
                          borderRadius: "999px",
                          fontSize: "10px",
                          fontWeight: 800,
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                          background:
                            video.status === "approved"
                              ? "#10b981"
                              : video.status === "rejected"
                              ? "#ef4444"
                              : "#f59e0b",
                          color: "white",
                          boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
                        }}
                      >
                        {video.status}
                      </span>

                      {/* Center Play Button Overlay */}
                      <button
                        onClick={() => setPreviewVideoUrl(video.youtubeVideoId)}
                        style={{
                          position: "absolute",
                          inset: 0,
                          margin: "auto",
                          width: "36px",
                          height: "36px",
                          borderRadius: "50%",
                          background: "rgba(239, 68, 68, 0.9)",
                          color: "white",
                          border: "none",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer",
                          boxShadow: "0 4px 10px rgba(0,0,0,0.3)",
                        }}
                      >
                        <Play size={16} fill="white" style={{ marginLeft: "2px" }} />
                      </button>

                      {/* Duration Tag */}
                      <span
                        style={{
                          position: "absolute",
                          bottom: "6px",
                          left: "6px",
                          background: "rgba(15, 23, 42, 0.8)",
                          color: "white",
                          fontSize: "10px",
                          fontWeight: 700,
                          padding: "1px 6px",
                          borderRadius: "4px",
                        }}
                      >
                        {formatDuration(video.duration)}
                      </span>
                    </div>

                    {/* Quick Preview Button */}
                    <button
                      onClick={() => setPreviewVideoUrl(video.youtubeVideoId)}
                      style={{
                        width: "100%",
                        height: "32px",
                        borderRadius: "8px",
                        background: "#ffffff",
                        border: "1px solid #e2e8f0",
                        color: "#334155",
                        fontSize: "0.75rem",
                        fontWeight: 600,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "5px",
                        cursor: "pointer",
                      }}
                    >
                      <Eye size={13} color="#64748b" />
                      <span>Quick Preview</span>
                    </button>
                  </div>

                  {/* Right Column: Video Details & Actions */}
                  <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                    <div>
                      {/* Title & Context Menu */}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem" }}>
                        <h4
                          style={{
                            fontSize: "0.95rem",
                            fontWeight: 700,
                            color: "#0f172a",
                            lineHeight: 1.3,
                          }}
                        >
                          {video.title}
                        </h4>
                        <button style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer", padding: "2px" }}>
                          <MoreVertical size={16} />
                        </button>
                      </div>

                      {/* Platform & Date */}
                      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginTop: "4px", fontSize: "0.75rem", color: "#64748b" }}>
                        <span
                          onClick={() => window.open(`https://www.youtube.com/watch?v=${video.youtubeVideoId}`, "_blank")}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "3px",
                            color: "#6366f1",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          <Play size={10} fill="#6366f1" />
                          <span>YouTube Video</span>
                        </span>
                        <span>•</span>
                        <span style={{ display: "flex", alignItems: "center", gap: "3px" }}>
                          <Calendar size={11} color="#94a3b8" />
                          <span>
                            {video.submittedAt && (video.submittedAt as unknown as Timestamp)?.toDate
                              ? (video.submittedAt as unknown as Timestamp).toDate().toLocaleDateString("en-IN", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                })
                              : "21 Aug 2026"}
                          </span>
                        </span>
                      </div>

                      {/* Coach Name */}
                      <div style={{ display: "flex", alignItems: "center", gap: "5px", marginTop: "8px", fontSize: "0.78rem" }}>
                        <User size={13} color="#64748b" />
                        <span style={{ color: "#64748b" }}>Coach:</span>
                        <strong style={{ color: "#0f172a" }}>{coachName}</strong>
                        <span style={{ color: "#64748b", fontSize: "0.72rem" }}>({coachSpec})</span>
                      </div>

                      {/* Short Description */}
                      <p style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "6px", lineHeight: 1.4 }}>
                        {video.category === "Powerlifting"
                          ? "Form check and technique breakdown."
                          : video.category === "Endurance"
                          ? "High energy workout with mobility focus."
                          : "Classic workout motivation video with good form and guidance."}
                      </p>

                      {/* Category Chips */}
                      <div style={{ display: "flex", gap: "4px", marginTop: "8px", flexWrap: "wrap" }}>
                        <span
                          style={{
                            padding: "2px 8px",
                            borderRadius: "6px",
                            fontSize: "11px",
                            fontWeight: 600,
                            background: "#eef2ff",
                            color: "#4f46e5",
                          }}
                        >
                          {video.category || "Strength"}
                        </span>
                        <span
                          style={{
                            padding: "2px 8px",
                            borderRadius: "6px",
                            fontSize: "11px",
                            fontWeight: 600,
                            background: "#f1f5f9",
                            color: "#475569",
                          }}
                        >
                          Workout
                        </span>
                      </div>
                    </div>

                    {/* Bottom Approve / Reject Action Buttons */}
                    <div style={{ display: "flex", gap: "0.6rem", marginTop: "1rem" }}>
                      <button
                        disabled={isUpdating || video.status === "approved"}
                        onClick={() => handleApprove(video)}
                        style={{
                          flex: 1,
                          height: "32px",
                          borderRadius: "8px",
                          border: "none",
                          background: "#4f46e5",
                          color: "white",
                          fontSize: "0.78rem",
                          fontWeight: 600,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "4px",
                          cursor: video.status === "approved" ? "default" : "pointer",
                          opacity: video.status === "approved" ? 0.6 : 1,
                          boxShadow: "0 2px 6px rgba(79, 70, 229, 0.2)",
                        }}
                      >
                        <Check size={14} />
                        <span>{video.status === "approved" ? "Approved" : "Approve"}</span>
                      </button>

                      <button
                        disabled={isUpdating || video.status === "rejected"}
                        onClick={() => setRejectingVideo(video)}
                        style={{
                          flex: 1,
                          height: "32px",
                          borderRadius: "8px",
                          background: "#fff5f5",
                          border: "1px solid #fecdd3",
                          color: "#e11d48",
                          fontSize: "0.78rem",
                          fontWeight: 600,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "4px",
                          cursor: video.status === "rejected" ? "default" : "pointer",
                          opacity: video.status === "rejected" ? 0.6 : 1,
                        }}
                      >
                        <XCircle size={14} />
                        <span>{video.status === "rejected" ? "Rejected" : "Reject"}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 4 Metric Cards (Placed at bottom so content is immediately visible) */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: "1.25rem", marginTop: "1rem" }}>
          {/* Card 1: Pending Videos */}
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
                  borderRadius: "10px",
                  background: "#eff6ff",
                  color: "#2563eb",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Play size={18} />
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontSize: "0.75rem", fontWeight: 500, color: "#94a3b8" }}>Pending Videos</p>
                <p style={{ fontSize: "1.65rem", fontWeight: 800, color: "#0f172a", lineHeight: 1.1, marginTop: "2px" }}>
                  {counts.pending}
                </p>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "0.85rem" }}>
              <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>Awaiting review</span>
              <Clock size={15} color="#94a3b8" />
            </div>
          </div>

          {/* Card 2: Approved (This Week) */}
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
                  borderRadius: "10px",
                  background: "#ecfdf5",
                  color: "#10b981",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Check size={18} />
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontSize: "0.75rem", fontWeight: 500, color: "#94a3b8" }}>Approved (This Week)</p>
                <p style={{ fontSize: "1.65rem", fontWeight: 800, color: "#0f172a", lineHeight: 1.1, marginTop: "2px" }}>
                  12
                </p>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "4px", marginTop: "0.85rem", fontSize: "0.75rem", fontWeight: 600, color: "#10b981" }}>
              <CheckCircle2 size={13} />
              <span>+18%</span>
              <span style={{ color: "#94a3b8", fontWeight: 400 }}>vs last week</span>
            </div>
          </div>

          {/* Card 3: Rejection Rate */}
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
                  borderRadius: "10px",
                  background: "#fef2f2",
                  color: "#ef4444",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <ShieldAlert size={18} />
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontSize: "0.75rem", fontWeight: 500, color: "#94a3b8" }}>Rejection Rate</p>
                <p style={{ fontSize: "1.65rem", fontWeight: 800, color: "#0f172a", lineHeight: 1.1, marginTop: "2px" }}>
                  14%
                </p>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "4px", marginTop: "0.85rem", fontSize: "0.75rem", fontWeight: 600, color: "#10b981" }}>
              <span>↓ 6%</span>
              <span style={{ color: "#94a3b8", fontWeight: 400 }}>vs last week</span>
            </div>
          </div>

          {/* Card 4: Total Reviewed */}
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
                  borderRadius: "10px",
                  background: "#f3e8ff",
                  color: "#9333ea",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Layers size={18} />
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontSize: "0.75rem", fontWeight: 500, color: "#94a3b8" }}>Total Reviewed</p>
                <p style={{ fontSize: "1.65rem", fontWeight: 800, color: "#0f172a", lineHeight: 1.1, marginTop: "2px" }}>
                  48
                </p>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "4px", marginTop: "0.85rem", fontSize: "0.75rem", fontWeight: 600, color: "#10b981" }}>
              <span>+22%</span>
              <span style={{ color: "#94a3b8", fontWeight: 400 }}>vs last week</span>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
