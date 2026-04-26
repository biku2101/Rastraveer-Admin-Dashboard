"use client";

import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { contentItems as initial, ContentItem, ContentCategory } from "@/lib/db";
import { formatDuration } from "@/lib/utils";
import {
  BookOpen,
  Plus,
  Edit2,
  Trash2,
  Play,
  Clock,
  X,
} from "lucide-react";

const CATEGORY_ICONS: Record<ContentCategory, string> = {
  Workouts: "🏋️",
  "Cooking Tutorials": "🍳",
  Meditation: "🧘",
};

const CATEGORY_COLORS: Record<ContentCategory, string> = {
  Workouts: "var(--accent-primary)",
  "Cooking Tutorials": "#10b981",
  Meditation: "#6366f1",
};

const CATEGORY_BG: Record<ContentCategory, string> = {
  Workouts: "linear-gradient(135deg, #6366f1, #3b82f6)",
  "Cooking Tutorials": "linear-gradient(135deg, #10b981, #34d399)",
  Meditation: "linear-gradient(135deg, #6366f1, #8b5cf6)",
};

const CATS: ContentCategory[] = ["Workouts", "Cooking Tutorials", "Meditation"];

type ModalState = { mode: "add" } | { mode: "edit"; item: ContentItem } | null;

const emptyForm = (): Omit<ContentItem, "id"> => ({
  title: "",
  category: "Workouts",
  videoUrl: "",
  thumbnail: "",
  durationSeconds: 0,
});

export default function ContentPage() {
  const [items, setItems] = useState<ContentItem[]>(initial);
  const [activeTab, setActiveTab] = useState<ContentCategory>("Workouts");
  const [modal, setModal] = useState<ModalState>(null);
  const [form, setForm] = useState(emptyForm());
  const [deleteConfirm, setDeleteConfirm] = useState<ContentItem | null>(null);

  const filtered = items.filter((i) => i.category === activeTab);

  const openAdd = () => {
    setForm(emptyForm());
    setModal({ mode: "add" });
  };

  const openEdit = (item: ContentItem) => {
    setForm({
      title: item.title,
      category: item.category,
      videoUrl: item.videoUrl,
      thumbnail: item.thumbnail,
      durationSeconds: item.durationSeconds,
    });
    setModal({ mode: "edit", item });
  };

  const handleSave = () => {
    if (!form.title.trim()) return;
    if (modal?.mode === "add") {
      setItems((prev) => [
        ...prev,
        { ...form, id: `cnt-${Date.now()}` },
      ]);
    } else if (modal?.mode === "edit") {
      setItems((prev) =>
        prev.map((i) => (i.id === modal.item.id ? { ...i, ...form } : i))
      );
    }
    setModal(null);
  };

  const handleDelete = (item: ContentItem) => setDeleteConfirm(item);
  const confirmDelete = () => {
    if (!deleteConfirm) return;
    setItems((prev) => prev.filter((i) => i.id !== deleteConfirm.id));
    setDeleteConfirm(null);
  };

  return (
    <DashboardLayout>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "2rem" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
            <BookOpen size={18} color="var(--accent-primary)" />
            <p style={{ fontSize: "0.8rem", color: "var(--accent-primary)", fontWeight: 500 }}>Management</p>
          </div>
          <h1 style={{ fontFamily: "var(--font-space), system-ui, sans-serif", fontSize: "1.75rem", fontWeight: 700, color: "var(--text-primary)" }}>
            Content Library
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginTop: "0.25rem" }}>
            {items.length} videos across 3 categories
          </p>
        </div>
        <button id="upload-video-btn" className="btn-primary" onClick={openAdd}>
          <Plus size={15} />
          Upload Video
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.5rem" }}>
        {CATS.map((cat) => (
          <button
            key={cat}
            id={`content-tab-${cat.toLowerCase().replace(" ", "-")}`}
            className={`tab-btn ${activeTab === cat ? "active" : ""}`}
            onClick={() => setActiveTab(cat)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              ...(activeTab === cat ? { borderColor: CATEGORY_COLORS[cat], color: CATEGORY_COLORS[cat], background: `${CATEGORY_COLORS[cat]}18` } : {}),
            }}
          >
            <span>{CATEGORY_ICONS[cat]}</span>
            {cat}
            <span
              style={{
                background: activeTab === cat ? `${CATEGORY_COLORS[cat]}30` : "var(--bg-elevated)",
                color: activeTab === cat ? CATEGORY_COLORS[cat] : "var(--text-secondary)",
                borderRadius: "999px",
                padding: "1px 7px",
                fontSize: "0.68rem",
                fontWeight: 600,
              }}
            >
              {items.filter((i) => i.category === cat).length}
            </span>
          </button>
        ))}
      </div>

      {/* Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
          gap: "1rem",
        }}
      >
        {filtered.map((item) => (
          <div
            key={item.id}
            className="glow-card"
            style={{ padding: "0", overflow: "hidden" }}
          >
            {/* Thumbnail */}
            <div
              style={{
                height: "160px",
                background: CATEGORY_BG[item.category],
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                position: "relative",
              }}
            >
              <div
                style={{
                  width: "52px",
                  height: "52px",
                  borderRadius: "50%",
                  background: "rgba(0,0,0,0.4)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  backdropFilter: "blur(4px)",
                  border: "1px solid rgba(255,255,255,0.2)",
                }}
              >
                <Play size={22} color="white" fill="white" style={{ marginLeft: "2px" }} />
              </div>
              <div
                style={{
                  position: "absolute",
                  bottom: "0.5rem",
                  right: "0.5rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.3rem",
                  background: "rgba(0,0,0,0.6)",
                  borderRadius: "6px",
                  padding: "2px 8px",
                  backdropFilter: "blur(4px)",
                }}
              >
                <Clock size={10} color="white" />
                <span style={{ fontSize: "0.72rem", color: "white", fontWeight: 600 }}>
                  {formatDuration(item.durationSeconds)}
                </span>
              </div>
              <div
                style={{
                  position: "absolute",
                  top: "0.5rem",
                  left: "0.5rem",
                  background: "rgba(0,0,0,0.5)",
                  borderRadius: "6px",
                  padding: "2px 8px",
                  backdropFilter: "blur(4px)",
                }}
              >
                <span style={{ fontSize: "0.68rem", color: "rgba(255,255,255,0.8)" }}>
                  {CATEGORY_ICONS[item.category]}
                </span>
              </div>
            </div>
            {/* Info */}
            <div style={{ padding: "1rem" }}>
              <p
                style={{
                  fontWeight: 600,
                  color: "var(--text-primary)",
                  fontSize: "0.9rem",
                  marginBottom: "0.75rem",
                  lineHeight: 1.4,
                }}
              >
                {item.title}
              </p>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button
                  id={`edit-${item.id}`}
                  className="btn-ghost"
                  style={{ flex: 1, justifyContent: "center", fontSize: "0.78rem" }}
                  onClick={() => openEdit(item)}
                >
                  <Edit2 size={12} /> Edit
                </button>
                <button
                  id={`delete-${item.id}`}
                  onClick={() => handleDelete(item)}
                  style={{
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "0.3rem",
                    padding: "0.4rem",
                    borderRadius: "8px",
                    border: "1px solid rgba(239,68,68,0.25)",
                    background: "transparent",
                    color: "#f87171",
                    cursor: "pointer",
                    fontSize: "0.78rem",
                    transition: "all 0.2s",
                  }}
                >
                  <Trash2 size={12} /> Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Upload/Edit Modal */}
      {modal && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ maxWidth: "520px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
              <h3 style={{ fontFamily: "var(--font-space), system-ui, sans-serif", fontWeight: 700, color: "var(--text-primary)", fontSize: "1.15rem" }}>
                {modal.mode === "add" ? "Upload New Video" : "Edit Video"}
              </h3>
              <button
                onClick={() => setModal(null)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}
              >
                <X size={18} />
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.78rem", color: "#8b9cc4", marginBottom: "0.4rem" }}>Title *</label>
                <input
                  id="content-title"
                  className="input-field"
                  placeholder="e.g. HIIT Fat Blaster – 20 Min"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.78rem", color: "#8b9cc4", marginBottom: "0.4rem" }}>Category</label>
                <select
                  id="content-category"
                  className="select-field"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value as ContentCategory })}
                  style={{ width: "100%" }}
                >
                  {CATS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "0.4rem" }}>Video File Upload</label>
                <div
                  style={{
                    border: "2px dashed var(--border-default)",
                    borderRadius: "10px",
                    padding: "1.5rem",
                    textAlign: "center",
                    cursor: "pointer",
                    background: "var(--bg-base)"
                  }}
                  onClick={() => document.getElementById('video-upload')?.click()}
                >
                  <input
                    id="video-upload"
                    type="file"
                    accept="video/*"
                    style={{ display: "none" }}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) setForm({ ...form, videoUrl: file.name });
                    }}
                  />
                  <p style={{ color: "var(--accent-primary)", fontWeight: 500, fontSize: "0.85rem", marginBottom: "0.25rem" }}>
                    Select video file
                  </p>
                  <p style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>
                    {form.videoUrl ? `Selected: ${form.videoUrl}` : "MP4, WebM, or OGG (Max 2GB)"}
                  </p>
                </div>
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.78rem", color: "#8b9cc4", marginBottom: "0.4rem" }}>Duration (seconds)</label>
                <input
                  id="content-duration"
                  className="input-field"
                  type="number"
                  placeholder="e.g. 1200"
                  value={form.durationSeconds || ""}
                  onChange={(e) => setForm({ ...form, durationSeconds: parseInt(e.target.value) || 0 })}
                />
              </div>
            </div>
            <div style={{ display: "flex", gap: "0.75rem", marginTop: "1.5rem" }}>
              <button className="btn-ghost" style={{ flex: 1, justifyContent: "center" }} onClick={() => setModal(null)}>
                Cancel
              </button>
              <button
                id="save-content"
                className="btn-primary"
                style={{ flex: 1, justifyContent: "center" }}
                onClick={handleSave}
              >
                {modal.mode === "add" ? "Upload Video" : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div className="modal-overlay">
          <div className="modal-box">
            <div
              style={{
                width: "52px",
                height: "52px",
                borderRadius: "14px",
                background: "rgba(239,68,68,0.15)",
                border: "1px solid rgba(239,68,68,0.3)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: "1rem",
              }}
            >
              <Trash2 size={22} color="#f87171" />
            </div>
            <h3 style={{ fontFamily: "var(--font-space), system-ui, sans-serif", fontWeight: 700, color: "var(--text-primary)", fontSize: "1.1rem", marginBottom: "0.5rem" }}>
              Delete Video?
            </h3>
            <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginBottom: "1.5rem" }}>
              <strong style={{ color: "var(--text-primary)" }}>&ldquo;{deleteConfirm.title}&rdquo;</strong> will be permanently removed.
            </p>
            <div style={{ display: "flex", gap: "0.75rem" }}>
              <button className="btn-ghost" style={{ flex: 1, justifyContent: "center" }} onClick={() => setDeleteConfirm(null)}>
                Cancel
              </button>
              <button
                id="confirm-delete"
                onClick={confirmDelete}
                style={{
                  flex: 1,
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
                Delete Video
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
