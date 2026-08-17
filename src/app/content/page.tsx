"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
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
  orderBy,
  limit,
  startAfter,
  QueryDocumentSnapshot,
  DocumentData,
  QueryConstraint,
} from "firebase/firestore";
import { VideoDocument, VideoStatus, ExpertDocument } from "@/types/firestore";
import {
  Video,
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
} from "lucide-react";

const PAGE_SIZE = 10;

export default function ContentPage() {
  const [videos, setVideos] = useState<VideoDocument[]>([]);
  const [experts, setExperts] = useState<ExpertDocument[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [lastDoc, setLastDoc] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"pending" | "approved" | "rejected" | "all">("pending");

  // Reject Modal State
  const [rejectingVideo, setRejectingVideo] = useState<VideoDocument | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Submit / Add Video Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [addForm, setAddForm] = useState({
    title: "",
    category: "Workout Tutorial",
    youtubeUrl: "",
    coachId: "",
    durationSeconds: 60,
  });
  const [submittingAdd, setSubmittingAdd] = useState<boolean>(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Toast Notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Helper to extract clean YouTube Video ID from full URLs or raw IDs
  const extractYoutubeId = (urlOrId: string): string => {
    if (!urlOrId) return "";
    const clean = urlOrId.trim();

    // Matching standard watch?v=, youtu.be/, /embed/ or /shorts/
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
    return "";
  };

  // Fetch Experts collection for author dropdown and in-memory joins
  const fetchExperts = async () => {
    try {
      const expertsSnap = await getDocs(collection(db, "experts"));
      const expertList: ExpertDocument[] = [];
      expertsSnap.forEach((docSnap) => {
        const data = docSnap.data() as Partial<ExpertDocument>;
        expertList.push({
          id: docSnap.id,
          name: data.name || "Unnamed Expert",
          specialization: data.specialization || "General Trainer",
          phone: data.phone,
          email: data.email,
          rating: data.rating,
        } as ExpertDocument);
      });
      setExperts(expertList);
    } catch (err: unknown) {
      console.error("Failed to load experts list:", err);
    }
  };

  // Helper to fetch paginated videos for the current active tab
  const fetchVideosPage = useCallback(
    async (tab: "pending" | "approved" | "rejected" | "all", cursor: QueryDocumentSnapshot<DocumentData> | null = null) => {
      const isInitial = !cursor;
      if (isInitial) {
        setLoading(true);
        setError(null);
      } else {
        setLoadingMore(true);
      }

      try {
        const baseCol = collection(db, "videos");
        const constraints: QueryConstraint[] = [];

        if (tab !== "all") {
          constraints.push(where("status", "==", tab));
        }

        // Try query with orderBy("submittedAt", "desc")
        constraints.push(orderBy("submittedAt", "desc"));

        if (cursor) {
          constraints.push(startAfter(cursor));
        }

        constraints.push(limit(PAGE_SIZE));

        let querySnapshot;
        try {
          const q = query(baseCol, ...constraints);
          querySnapshot = await getDocs(q);
        } catch (indexErr: unknown) {
          // Fallback without composite index if index is missing in development
          console.warn("Composite query index fallback:", indexErr);
          const fallbackConstraints: QueryConstraint[] = [];
          if (tab !== "all") {
            fallbackConstraints.push(where("status", "==", tab));
          }
          if (cursor) {
            fallbackConstraints.push(startAfter(cursor));
          }
          fallbackConstraints.push(limit(PAGE_SIZE));
          const fallbackQ = query(baseCol, ...fallbackConstraints);
          querySnapshot = await getDocs(fallbackQ);
        }

        const videoList: VideoDocument[] = [];
        querySnapshot.forEach((docSnap) => {
          const data = docSnap.data() as Partial<VideoDocument>;
          const coachId = data.coachId || data.uploadedBy || "";

          videoList.push({
            ...data,
            id: docSnap.id,
            title: data.title || "Untitled Video",
            category: data.category || "Workout",
            coachId,
            youtubeVideoId: data.youtubeVideoId || "",
            status: (data.status as VideoStatus) || "pending",
            submittedAt: data.submittedAt || Timestamp.now(),
          } as VideoDocument);
        });

        if (isInitial) {
          setVideos(videoList);
        } else {
          setVideos((prev) => [...prev, ...videoList]);
        }

        const lastVisible = querySnapshot.docs[querySnapshot.docs.length - 1] || null;
        setLastDoc(lastVisible);
        setHasMore(querySnapshot.docs.length === PAGE_SIZE);
      } catch (err: unknown) {
        console.error("Failed to fetch videos from Firestore:", err);
        setError("Failed to load videos. Please check your network and Firestore permissions.");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    []
  );

  // Load Experts on mount
  useEffect(() => {
    fetchExperts();
  }, []);

  // Fetch initial page whenever active tab changes
  useEffect(() => {
    setLastDoc(null);
    setHasMore(false);
    fetchVideosPage(activeTab, null);
  }, [activeTab, fetchVideosPage]);

  // Load More Button Handler
  const handleLoadMore = () => {
    if (!loadingMore && hasMore && lastDoc) {
      fetchVideosPage(activeTab, lastDoc);
    }
  };

  // Expert Map by ID for rapid in-memory lookup
  const expertMap = useMemo(() => {
    const map = new Map<string, ExpertDocument>();
    experts.forEach((exp) => {
      if (exp.id) map.set(exp.id, exp);
    });
    return map;
  }, [experts]);

  // Approve Video Action
  const handleApprove = async (video: VideoDocument) => {
    if (!video.id) return;
    setUpdatingId(video.id);

    const now = Timestamp.now();

    // 1. Optimistic Update (remove from pending if on pending tab, or mark approved)
    if (activeTab === "pending") {
      setVideos((prev) => prev.filter((v) => v.id !== video.id));
    } else {
      setVideos((prev) =>
        prev.map((v) =>
          v.id === video.id
            ? { ...v, status: "approved", reviewedAt: now, reviewedBy: "admin" }
            : v
        )
      );
    }

    try {
      await updateDoc(doc(db, "videos", video.id), {
        status: "approved",
        reviewedAt: now,
        reviewedBy: "admin",
      });
      showToast(`✓ Coach content "${video.title}" approved successfully!`);
    } catch (err: unknown) {
      console.error("Error approving video:", err);
      // Refresh to restore accurate state
      fetchVideosPage(activeTab, null);
      alert("Failed to approve video in database.");
    } finally {
      setUpdatingId(null);
    }
  };

  // Reject Video Action
  const handleConfirmReject = async () => {
    if (!rejectingVideo || !rejectingVideo.id) return;
    const targetId = rejectingVideo.id;
    const reason = rejectionReason.trim() || "Content guidelines not met.";
    const now = Timestamp.now();

    setUpdatingId(targetId);
    setRejectingVideo(null);

    // 1. Optimistic Update (remove from pending if on pending tab, or mark rejected)
    if (activeTab === "pending") {
      setVideos((prev) => prev.filter((v) => v.id !== targetId));
    } else {
      setVideos((prev) =>
        prev.map((v) =>
          v.id === targetId
            ? {
                ...v,
                status: "rejected",
                rejectionReason: reason,
                reviewedAt: now,
                reviewedBy: "admin",
              }
            : v
        )
      );
    }

    try {
      await updateDoc(doc(db, "videos", targetId), {
        status: "rejected",
        rejectionReason: reason,
        reviewedAt: now,
        reviewedBy: "admin",
      });
      showToast(`Video marked as rejected with coach feedback.`);
    } catch (err: unknown) {
      console.error("Error rejecting video:", err);
      fetchVideosPage(activeTab, null);
      alert("Failed to update rejection in Firestore.");
    } finally {
      setUpdatingId(null);
      setRejectionReason("");
    }
  };

  // Add / Submit Video to Firestore with Dynamic Coach Selection
  const handleAddVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanYtId = extractYoutubeId(addForm.youtubeUrl);

    if (!addForm.title.trim()) {
      setAddError("Please provide a video title.");
      return;
    }
    if (!addForm.coachId.trim()) {
      setAddError("Please select an expert coach from the dropdown.");
      return;
    }
    if (!cleanYtId || cleanYtId.length !== 11) {
      setAddError("Invalid YouTube URL or ID. Please provide a direct link to a video (e.g. https://youtu.be/xxx or watch?v=xxx).");
      return;
    }

    try {
      setSubmittingAdd(true);
      setAddError(null);

      const now = Timestamp.now();
      const newVideoData: Omit<VideoDocument, "id"> & { createdBy: string } = {
        title: addForm.title.trim(),
        category: addForm.category.trim(),
        youtubeVideoId: cleanYtId,
        coachId: addForm.coachId.trim(),
        duration: Number(addForm.durationSeconds) || 60,
        status: "pending",
        submittedAt: now,
        createdBy: "Somesh Sinha",
      };

      const docRef = await addDoc(collection(db, "videos"), newVideoData);
      const createdVideo: VideoDocument = {
        ...newVideoData,
        id: docRef.id,
      };

      // If we are on pending or all tab, prepend
      if (activeTab === "pending" || activeTab === "all") {
        setVideos((prev) => [createdVideo, ...prev]);
      }

      setIsAddModalOpen(false);
      setAddForm({
        title: "",
        category: "Workout Tutorial",
        youtubeUrl: "",
        coachId: experts.length > 0 ? experts[0].id || "" : "",
        durationSeconds: 60,
      });
      showToast(`Expert video submission added to queue!`);
    } catch (err: unknown) {
      console.error("Failed to add video:", err);
      setAddError("Failed to save video to database.");
    } finally {
      setSubmittingAdd(false);
    }
  };

  const formatTimestamp = (ts?: Timestamp | null): string => {
    if (!ts || !ts.toDate) return "—";
    return ts.toDate().toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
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
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: "2rem",
          flexWrap: "wrap",
          gap: "1rem",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
            <Video size={18} color="var(--accent-primary)" />
            <p style={{ fontSize: "0.8rem", color: "var(--accent-primary)", fontWeight: 500 }}>Expert Content Review</p>
          </div>
          <h1
            style={{
              fontFamily: "var(--font-space), system-ui, sans-serif",
              fontSize: "1.75rem",
              fontWeight: 700,
              color: "var(--text-primary)",
            }}
          >
            Video Verification Queue
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginTop: "0.25rem" }}>
            Review, verify, and approve coach/expert submitted exercise and training videos before they go live to users.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <button
            onClick={() => fetchVideosPage(activeTab, null)}
            disabled={loading}
            className="btn-ghost"
            style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.85rem" }}
            title="Refresh Videos"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            id="add-video-btn"
            onClick={() => {
              setAddError(null);
              if (experts.length > 0 && !addForm.coachId) {
                setAddForm((prev) => ({ ...prev, coachId: experts[0].id || "" }));
              }
              setIsAddModalOpen(true);
            }}
            className="btn-primary"
            style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.85rem" }}
          >
            <Plus size={16} />
            Submit Coach Video
          </button>
        </div>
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

      {/* Filter Tabs */}
      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.75rem", flexWrap: "wrap" }}>
        {[
          { key: "pending", label: "Pending Review" },
          { key: "approved", label: "Approved Content" },
          { key: "rejected", label: "Rejected Content" },
          { key: "all", label: "All Submissions" },
        ].map(({ key, label }) => {
          const isActive = activeTab === key;
          return (
            <button
              key={key}
              id={`tab-${key}`}
              onClick={() => setActiveTab(key as typeof activeTab)}
              className={`tab-btn ${isActive ? "active" : ""}`}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                fontSize: "0.85rem",
                padding: "0.5rem 1rem",
              }}
            >
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Loading Skeleton / Empty State / Grid */}
      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "40vh", gap: "1rem" }}>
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
          <p style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>Loading {activeTab} videos (batch of 10)...</p>
        </div>
      ) : videos.length === 0 ? (
        <div className="glow-card" style={{ padding: "4rem 2rem", textAlign: "center" }}>
          <div
            style={{
              width: "60px",
              height: "60px",
              borderRadius: "18px",
              background: "rgba(99,102,241,0.1)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 1rem",
            }}
          >
            {activeTab === "pending" ? (
              <Sparkles size={28} color="var(--accent-primary)" />
            ) : (
              <Inbox size={28} color="var(--text-muted)" />
            )}
          </div>
          <h3 style={{ fontFamily: "var(--font-space), system-ui, sans-serif", fontSize: "1.25rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "0.5rem" }}>
            {activeTab === "pending"
              ? "All Clear! No Pending Coach Videos"
              : `No ${activeTab} videos found`}
          </h3>
          <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", maxWidth: "420px", margin: "0 auto 1.5rem" }}>
            {activeTab === "pending"
              ? "There are currently no expert videos awaiting approval. New coach-submitted content will appear here for review."
              : "Try switching to another tab or submit a new video above."}
          </p>
          {activeTab === "pending" && (
            <button
              onClick={() => {
                setAddError(null);
                if (experts.length > 0 && !addForm.coachId) {
                  setAddForm((prev) => ({ ...prev, coachId: experts[0].id || "" }));
                }
                setIsAddModalOpen(true);
              }}
              className="btn-primary"
              style={{ fontSize: "0.85rem", padding: "0.5rem 1rem", margin: "0 auto" }}
            >
              <Plus size={15} />
              Submit Coach Video
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Video Cards Grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))",
              gap: "1.5rem",
            }}
          >
            {videos.map((video) => {
              const ytId = extractYoutubeId(video.youtubeVideoId);
              const isUpdating = updatingId === video.id;
              const expert = video.coachId ? expertMap.get(video.coachId) : undefined;
              const coachDisplayName = expert
                ? `${expert.name} (${expert.specialization})`
                : video.coachId || "Unknown Coach";

              return (
                <div
                  key={video.id || video.title}
                  className="glow-card"
                  style={{
                    padding: "0",
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                    border:
                      video.status === "pending"
                        ? "1px solid rgba(234, 179, 8, 0.3)"
                        : video.status === "approved"
                        ? "1px solid rgba(34, 197, 94, 0.3)"
                        : "1px solid rgba(239, 68, 68, 0.3)",
                  }}
                >
                  {/* Embedded Responsive YouTube Player */}
                  <div style={{ position: "relative", width: "100%", background: "#000" }}>
                    {ytId ? (
                      <iframe
                        src={`https://www.youtube.com/embed/${ytId}`}
                        title={video.title}
                        className="w-full aspect-video border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <div
                        className="w-full aspect-video flex flex-col items-center justify-center bg-slate-900 text-slate-400 p-4 text-center"
                      >
                        <AlertCircle size={28} color="#f87171" className="mb-2" />
                        <p className="text-xs">Invalid YouTube Video ID</p>
                      </div>
                    )}

                    {/* Status Badge Overlay */}
                    <div
                      style={{
                        position: "absolute",
                        top: "0.75rem",
                        right: "0.75rem",
                        zIndex: 10,
                      }}
                    >
                      <span
                        style={{
                          padding: "3px 10px",
                          borderRadius: "999px",
                          fontSize: "0.72rem",
                          fontWeight: 700,
                          textTransform: "uppercase",
                          letterSpacing: "0.05em",
                          boxShadow: "0 2px 8px rgba(0,0,0,0.5)",
                          ...(video.status === "approved"
                            ? { background: "#22c55e", color: "white" }
                            : video.status === "rejected"
                            ? { background: "#ef4444", color: "white" }
                            : { background: "#eab308", color: "#000" }),
                        }}
                      >
                        {video.status}
                      </span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div style={{ padding: "1.25rem", flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                    <div>
                      {/* Category & Date */}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                        <span className="text-xs px-2.5 py-0.5 rounded-md bg-slate-800 text-indigo-300 border border-indigo-500/30 font-medium">
                          {video.category || "Workout"}
                        </span>
                        <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                          {formatTimestamp(video.submittedAt)}
                        </span>
                      </div>

                      {/* Title */}
                      <h3
                        style={{
                          fontFamily: "var(--font-space), system-ui, sans-serif",
                          fontSize: "1.05rem",
                          fontWeight: 700,
                          color: "var(--text-primary)",
                          marginBottom: "0.5rem",
                          lineHeight: 1.3,
                        }}
                      >
                        {video.title}
                      </h3>

                      {/* Coach ID & Expert Name In-Memory Join */}
                      <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", marginBottom: "0.75rem", flexWrap: "wrap" }}>
                        <UserCheck size={14} color="var(--accent-primary)" className="shrink-0" />
                        <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                          Coach: <strong style={{ color: "var(--text-primary)" }}>{coachDisplayName}</strong>
                        </p>
                        {expert && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                            {video.coachId}
                          </span>
                        )}
                      </div>

                      {/* Rejection Reason display if rejected */}
                      {video.status === "rejected" && video.rejectionReason && (
                        <div
                          style={{
                            background: "rgba(239, 68, 68, 0.1)",
                            border: "1px solid rgba(239, 68, 68, 0.25)",
                            borderRadius: "8px",
                            padding: "0.6rem 0.75rem",
                            marginBottom: "0.75rem",
                            fontSize: "0.78rem",
                            color: "#f87171",
                          }}
                        >
                          <strong>Rejection Reason:</strong> {video.rejectionReason}
                        </div>
                      )}
                    </div>

                    {/* Actions Row */}
                    <div style={{ marginTop: "1rem", paddingTop: "0.75rem", borderTop: "1px solid var(--border-subtle)" }}>
                      {video.status === "pending" ? (
                        <div style={{ display: "flex", gap: "0.6rem" }}>
                          <button
                            id={`approve-${video.id}`}
                            disabled={isUpdating}
                            onClick={() => handleApprove(video)}
                            style={{
                              flex: 1,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: "0.4rem",
                              padding: "0.55rem 0.75rem",
                              borderRadius: "10px",
                              fontSize: "0.82rem",
                              fontWeight: 600,
                              cursor: isUpdating ? "not-allowed" : "pointer",
                              background: "linear-gradient(135deg, #22c55e, #16a34a)",
                              color: "white",
                              border: "none",
                              boxShadow: "0 4px 12px rgba(34, 197, 94, 0.25)",
                              opacity: isUpdating ? 0.6 : 1,
                            }}
                          >
                            <CheckCircle2 size={16} />
                            Approve
                          </button>

                          <button
                            id={`reject-${video.id}`}
                            disabled={isUpdating}
                            onClick={() => {
                              setRejectionReason("");
                              setRejectingVideo(video);
                            }}
                            style={{
                              flex: 1,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: "0.4rem",
                              padding: "0.55rem 0.75rem",
                              borderRadius: "10px",
                              fontSize: "0.82rem",
                              fontWeight: 600,
                              cursor: isUpdating ? "not-allowed" : "pointer",
                              background: "transparent",
                              border: "1px solid rgba(239, 68, 68, 0.4)",
                              color: "#f87171",
                              opacity: isUpdating ? 0.6 : 1,
                            }}
                          >
                            <XCircle size={16} />
                            Reject
                          </button>
                        </div>
                      ) : (
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                            Reviewed: {video.reviewedAt ? formatTimestamp(video.reviewedAt) : "Completed"}
                          </span>
                          <a
                            href={`https://youtube.com/watch?v=${ytId}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-ghost text-xs flex items-center gap-1 text-slate-400 hover:text-white"
                            style={{ padding: "0.25rem 0.5rem" }}
                          >
                            <ExternalLink size={13} />
                            Open on YouTube
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination & Load More Controls */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", marginTop: "2.5rem", gap: "0.75rem" }}>
            {hasMore ? (
              <button
                id="load-more-btn"
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="btn-ghost"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  padding: "0.65rem 1.5rem",
                  fontSize: "0.875rem",
                  borderRadius: "12px",
                  border: "1px solid rgba(99, 102, 241, 0.3)",
                  background: "rgba(99, 102, 241, 0.08)",
                  color: "var(--text-primary)",
                  cursor: loadingMore ? "not-allowed" : "pointer",
                }}
              >
                {loadingMore ? (
                  <>
                    <div
                      style={{
                        width: "16px",
                        height: "16px",
                        border: "2px solid rgba(99, 102, 241, 0.3)",
                        borderTopColor: "var(--accent-primary)",
                        borderRadius: "50%",
                        animation: "spin 0.6s linear infinite",
                      }}
                    />
                    <span>Loading next batch...</span>
                  </>
                ) : (
                  <>
                    <ChevronDown size={16} />
                    <span>Load More Videos (Next 10)</span>
                  </>
                )}
              </button>
            ) : (
              <p style={{ color: "var(--text-muted)", fontSize: "0.8rem", letterSpacing: "0.02em" }}>
                ✓ Showing all {videos.length} loaded {activeTab === "all" ? "" : activeTab} video{videos.length !== 1 ? "s" : ""}
              </p>
            )}
          </div>
        </>
      )}

      {/* Reject Modal */}
      {rejectingVideo && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ maxWidth: "480px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <div
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "10px",
                    background: "rgba(239,68,68,0.15)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <XCircle size={20} color="#f87171" />
                </div>
                <div>
                  <h3 style={{ fontFamily: "var(--font-space), system-ui, sans-serif", fontWeight: 700, color: "var(--text-primary)", fontSize: "1.15rem" }}>
                    Reject Coach Submission
                  </h3>
                  <p style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                    Feedback for <strong style={{ color: "var(--text-secondary)" }}>{rejectingVideo.title}</strong>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setRejectingVideo(null)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Quick Reason Suggestions */}
            <div style={{ marginBottom: "1rem" }}>
              <label style={{ display: "block", fontSize: "0.78rem", color: "var(--text-secondary)", marginBottom: "0.4rem" }}>
                Quick Suggestions:
              </label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                {[
                  "Exercise tutorial does not meet safety standards",
                  "Audio is unclear / heavy background noise",
                  "Video is set to Private on YouTube",
                  "Incorrect form demonstrated in tutorial",
                ].map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setRejectionReason(reason)}
                    className="text-xs px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
                  >
                    {reason}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Reason Textarea */}
            <div style={{ marginBottom: "1.25rem" }}>
              <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 500, color: "var(--text-secondary)", marginBottom: "0.4rem" }}>
                Rejection Reason / Coach Feedback *
              </label>
              <textarea
                className="input-field"
                rows={3}
                placeholder="Explain why this content submission was rejected..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                required
                style={{ resize: "vertical" }}
              />
            </div>

            <div style={{ display: "flex", gap: "0.75rem" }}>
              <button
                type="button"
                className="btn-ghost"
                style={{ flex: 1, justifyContent: "center" }}
                onClick={() => setRejectingVideo(null)}
              >
                Cancel
              </button>
              <button
                id="confirm-reject-btn"
                type="button"
                onClick={handleConfirmReject}
                style={{
                  flex: 1.2,
                  padding: "0.6rem",
                  borderRadius: "10px",
                  border: "none",
                  cursor: "pointer",
                  fontWeight: 600,
                  fontSize: "0.875rem",
                  background: "linear-gradient(135deg, #ef4444, #dc2626)",
                  color: "white",
                  boxShadow: "0 4px 15px rgba(239,68,68,0.3)",
                }}
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Submit Video Modal with Dynamic Expert Dropdown */}
      {isAddModalOpen && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ maxWidth: "520px" }}>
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
                  <Plus size={18} color="var(--accent-primary)" />
                </div>
                <div>
                  <h3 style={{ fontFamily: "var(--font-space), system-ui, sans-serif", fontWeight: 700, color: "var(--text-primary)", fontSize: "1.15rem" }}>
                    Submit Coach Content
                  </h3>
                  <p style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                    Submit an unlisted YouTube video on behalf of an Expert/Coach
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}
              >
                <X size={20} />
              </button>
            </div>

            {addError && (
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
                <span>{addError}</span>
              </div>
            )}

            <form onSubmit={handleAddVideo} style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
              {/* Title */}
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 500, color: "var(--text-secondary)", marginBottom: "0.4rem" }}>
                  Video Title *
                </label>
                <input
                  id="video-title"
                  className="input-field"
                  placeholder="e.g. Perfect Deadlift Mechanics – Coach Tutorial"
                  value={addForm.title}
                  onChange={(e) => setAddForm({ ...addForm, title: e.target.value })}
                  required
                />
              </div>

              {/* Dynamic Expert / Coach Select Dropdown */}
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 500, color: "var(--text-secondary)", marginBottom: "0.4rem" }}>
                  Expert Coach (Author) *
                </label>
                {experts.length === 0 ? (
                  <div style={{ background: "var(--bg-base)", padding: "0.75rem", borderRadius: "8px", border: "1px solid var(--border-subtle)" }}>
                    <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginBottom: "0.4rem" }}>
                      No registered experts found in database. Enter Coach ID manually:
                    </p>
                    <input
                      id="video-coach-id-manual"
                      className="input-field"
                      placeholder="e.g. coach_101 or expert_uid"
                      value={addForm.coachId}
                      onChange={(e) => setAddForm({ ...addForm, coachId: e.target.value })}
                      required
                    />
                  </div>
                ) : (
                  <select
                    id="video-coach-select"
                    className="select-field"
                    style={{ width: "100%" }}
                    value={addForm.coachId}
                    onChange={(e) => setAddForm({ ...addForm, coachId: e.target.value })}
                    required
                  >
                    <option value="">-- Select an Expert Coach --</option>
                    {experts.map((exp) => (
                      <option key={exp.id} value={exp.id}>
                        {exp.name} - {exp.specialization}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* YouTube Link */}
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 500, color: "var(--text-secondary)", marginBottom: "0.4rem" }}>
                  YouTube Video Link or ID *
                </label>
                <input
                  id="video-youtube-url"
                  className="input-field"
                  placeholder="https://youtu.be/xxxx or raw YouTube ID"
                  value={addForm.youtubeUrl}
                  onChange={(e) => setAddForm({ ...addForm, youtubeUrl: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 500, color: "var(--text-secondary)", marginBottom: "0.4rem" }}>
                    Category
                  </label>
                  <select
                    id="video-category"
                    className="select-field"
                    style={{ width: "100%" }}
                    value={addForm.category}
                    onChange={(e) => setAddForm({ ...addForm, category: e.target.value })}
                  >
                    <option value="Workout Tutorial">Workout Tutorial</option>
                    <option value="Form & Posture">Form & Posture</option>
                    <option value="Cardio & HIIT">Cardio & HIIT</option>
                    <option value="Yoga & Recovery">Yoga & Recovery</option>
                    <option value="Nutrition Guide">Nutrition Guide</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 500, color: "var(--text-secondary)", marginBottom: "0.4rem" }}>
                    Duration (seconds)
                  </label>
                  <input
                    id="video-duration"
                    type="number"
                    min="1"
                    className="input-field"
                    placeholder="60"
                    value={addForm.durationSeconds}
                    onChange={(e) => setAddForm({ ...addForm, durationSeconds: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div style={{ display: "flex", gap: "0.75rem", marginTop: "1rem" }}>
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ flex: 1, justifyContent: "center" }}
                  onClick={() => setIsAddModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  id="submit-video-btn"
                  type="submit"
                  disabled={submittingAdd}
                  className="btn-primary"
                  style={{ flex: 1.5, justifyContent: "center", opacity: submittingAdd ? 0.7 : 1 }}
                >
                  {submittingAdd ? "Submitting..." : "Submit to Verification Queue"}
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
