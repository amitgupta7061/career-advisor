"use client";
import { useEffect, useState } from "react";
import styles from "../../dashboard/dashboard.module.css";
import AdminSidebar from "@/components/AdminSidebar/AdminSidebar";
import { api } from "@/lib/api";

export default function AdminLearningPage() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({
    title: "",
    platform: "freeCodeCamp",
    url: "",
    category: "Web Development",
    difficulty: "intermediate",
    durationHours: 20,
    isFree: true,
    skillTags: "",
  });

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await api.getCourses();
        if (active && res.success) setCourses(res.data || []);
      } catch (err) {
        if (active) setError(err.message || "Could not load courses.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const res = await api.adminCreateCourse(form);
      if (res.success && res.data) {
        setCourses((prev) => [res.data, ...prev]);
        setForm({
          title: "",
          platform: "freeCodeCamp",
          url: "",
          category: "Web Development",
          difficulty: "intermediate",
          durationHours: 20,
          isFree: true,
          skillTags: "",
        });
        setShowForm(false);
        setNotice(`Course "${res.data.title}" added.`);
      }
    } catch (err) {
      setError(err.message || "Failed to add course.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id, title) {
    setError("");
    setNotice("");
    try {
      const res = await api.adminDeleteCourse(id);
      if (res.success) {
        setCourses((prev) => prev.filter((c) => c.id !== id));
        setNotice(`Removed course "${title}".`);
      }
    } catch (err) {
      setError(err.message || "Failed to delete course.");
    }
  }

  return (
    <div className={styles.dashboard}>
      <AdminSidebar />

      <main className={styles.mainContent}>
        <header className={styles.topBar}>
          <div className={styles.pageHeader}>
            <h1 className={styles.pageTitle}>Courses & Learning Resources 📚</h1>
            <p className={styles.pageSubtitle}>
              Manage verified courses, tutorials, and skill resources used in student learning roadmaps
            </p>
          </div>
          <div className={styles.topBarActions}>
            <button onClick={() => setShowForm(!showForm)} className="btn btn-primary btn-sm">
              {showForm ? "Close Form" : "+ Add Course"}
            </button>
          </div>
        </header>

        {notice && (
          <div style={{ padding: "12px 16px", borderRadius: "var(--radius-md)", background: "var(--success-50)", border: "1px solid var(--success-200)", color: "var(--success-700)", marginBottom: "18px", fontSize: "0.875rem" }}>
            ✅ {notice}
          </div>
        )}
        {error && (
          <div style={{ padding: "12px 16px", borderRadius: "var(--radius-md)", background: "var(--danger-50)", border: "1px solid var(--danger-200)", color: "var(--danger-600)", marginBottom: "18px", fontSize: "0.875rem" }}>
            ⚠️ {error}
          </div>
        )}

        {showForm && (
          <div className="card" style={{ padding: "24px", marginBottom: "24px" }}>
            <h3 style={{ margin: "0 0 16px 0", fontSize: "1.125rem", fontWeight: 700 }}>Add Learning Resource</h3>
            <form onSubmit={handleCreate} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: "14px" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Course Title *</label>
                <input type="text" required placeholder="e.g. Full Stack Open" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-field" />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Platform</label>
                <input type="text" placeholder="e.g. Coursera, freeCodeCamp, YouTube" value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })} className="input-field" />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Resource URL *</label>
                <input type="url" required placeholder="https://..." value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} className="input-field" />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Category</label>
                <input type="text" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-field" />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Difficulty</label>
                <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })} className="input-field">
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Duration (Hours)</label>
                <input type="number" value={form.durationHours} onChange={(e) => setForm({ ...form, durationHours: e.target.value })} className="input-field" />
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Skill Tags (comma-separated)</label>
                <input type="text" placeholder="e.g. React, Node.js, REST APIs" value={form.skillTags} onChange={(e) => setForm({ ...form, skillTags: e.target.value })} className="input-field" />
              </div>
              <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                  <input type="checkbox" checked={form.isFree} onChange={(e) => setForm({ ...form, isFree: e.target.checked })} style={{ width: "16px", height: "16px" }} />
                  Free Resource
                </label>
                <button type="submit" disabled={saving} className="btn btn-primary">
                  {saving ? "Saving…" : "Save Course"}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className={styles.cardsGrid}>
          {loading ? (
            <p style={{ color: "var(--text-secondary)" }}>Loading courses…</p>
          ) : (
            courses.map((c) => (
              <div key={c.id} className="card" style={{ padding: "20px", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "12px" }}>
                <div>
                  <div style={{ display: "flex", gap: "6px", marginBottom: "8px", flexWrap: "wrap" }}>
                    <span className="badge badge-primary">{c.platform}</span>
                    <span className={`badge ${c.is_free ? "badge-success" : "badge-warning"}`}>{c.is_free ? "Free" : "Paid"}</span>
                    <span className="badge badge-neutral" style={{ textTransform: "capitalize" }}>{c.difficulty}</span>
                  </div>
                  <h3 style={{ margin: "0 0 6px 0", fontSize: "1.0625rem", fontWeight: 700 }}>{c.title}</h3>
                  <p style={{ margin: "0 0 10px 0", fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                    {c.category} · ⏱️ {c.duration_hours || 20} hrs
                  </p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                    {(c.skill_tags || []).map((t) => (
                      <span key={t} className="badge badge-neutral" style={{ fontSize: "0.75rem" }}>{t}</span>
                    ))}
                  </div>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "10px", borderTop: "1px solid var(--border-light)" }}>
                  <a href={c.url} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
                    Open Course ↗
                  </a>
                  <button onClick={() => handleDelete(c.id, c.title)} className="btn btn-danger btn-sm">
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
