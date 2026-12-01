"use client";
import { useEffect, useState } from "react";
import styles from "../../dashboard/dashboard.module.css";
import AdminSidebar from "@/components/AdminSidebar/AdminSidebar";
import { api } from "@/lib/api";

export default function AdminCareersPage() {
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({
    title: "",
    category: "Software Engineering",
    description: "",
    avgSalaryMin: 800000,
    avgSalaryMax: 2200000,
    demandLevel: "high",
    growthRate: "+24% YoY",
    requiredSkills: "",
    niceToHave: "",
  });

  useEffect(() => {
    let active = true;
    async function fetchInitial() {
      try {
        const res = await api.getCareerRoles();
        if (active && res.success) setRoles(res.data || []);
      } catch (err) {
        if (active) setError(err.message || "Could not load career roles.");
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchInitial();
    return () => { active = false; };
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const res = await api.adminCreateCareerRole(form);
      if (res.success && res.data) {
        setRoles((prev) => [res.data, ...prev]);
        setForm({
          title: "",
          category: "Software Engineering",
          description: "",
          avgSalaryMin: 800000,
          avgSalaryMax: 2200000,
          demandLevel: "high",
          growthRate: "+24% YoY",
          requiredSkills: "",
          niceToHave: "",
        });
        setShowForm(false);
        setNotice(`Career role "${res.data.title}" added to catalog.`);
      }
    } catch (err) {
      setError(err.message || "Failed to create career role.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id, title) {
    setError("");
    setNotice("");
    try {
      const res = await api.adminDeleteCareerRole(id);
      if (res.success) {
        setRoles((prev) => prev.filter((r) => r.id !== id));
        setNotice(`Removed "${title}" from career catalog.`);
      }
    } catch (err) {
      setError(err.message || "Failed to delete career role.");
    }
  }

  return (
    <div className={styles.dashboard}>
      <AdminSidebar />

      <main className={styles.mainContent}>
        <header className={styles.topBar}>
          <div className={styles.pageHeader}>
            <h1 className={styles.pageTitle}>Career Paths & Skill Catalog 🎯</h1>
            <p className={styles.pageSubtitle}>
              Add and manage career roles, salary benchmarks, and required skills used by the AI recommendation engine
            </p>
          </div>
          <div className={styles.topBarActions}>
            <button onClick={() => setShowForm(!showForm)} className="btn btn-primary btn-sm">
              {showForm ? "Close Form" : "+ Add Career Role"}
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
            <h3 style={{ margin: "0 0 16px 0", fontSize: "1.125rem", fontWeight: 700 }}>Add New Career Role</h3>
            <form onSubmit={handleCreate} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: "14px" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Role Title *</label>
                <input type="text" required placeholder="e.g. Platform Engineer" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-field" />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Category / Domain</label>
                <input type="text" placeholder="e.g. Cloud & Infrastructure" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-field" />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Min Salary (INR/yr)</label>
                <input type="number" value={form.avgSalaryMin} onChange={(e) => setForm({ ...form, avgSalaryMin: e.target.value })} className="input-field" />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Max Salary (INR/yr)</label>
                <input type="number" value={form.avgSalaryMax} onChange={(e) => setForm({ ...form, avgSalaryMax: e.target.value })} className="input-field" />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Required Skills (comma-separated)</label>
                <input type="text" required placeholder="e.g. Docker, Kubernetes, Go, Terraform" value={form.requiredSkills} onChange={(e) => setForm({ ...form, requiredSkills: e.target.value })} className="input-field" />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Nice to Have (comma-separated)</label>
                <input type="text" placeholder="e.g. Prometheus, Helm" value={form.niceToHave} onChange={(e) => setForm({ ...form, niceToHave: e.target.value })} className="input-field" />
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Role Description</label>
                <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field" />
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <button type="submit" disabled={saving} className="btn btn-primary">
                  {saving ? "Saving…" : "Save Career Role"}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className={styles.cardsGrid}>
          {loading ? (
            <p style={{ color: "var(--text-secondary)" }}>Loading career catalog…</p>
          ) : (
            roles.map((r) => (
              <div key={r.id} className="card" style={{ padding: "20px", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "12px" }}>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px", marginBottom: "8px" }}>
                    <div>
                      <span className="badge badge-primary" style={{ marginBottom: "6px" }}>{r.category}</span>
                      <h3 style={{ margin: 0, fontSize: "1.0625rem", fontWeight: 700 }}>{r.title}</h3>
                    </div>
                    <button onClick={() => handleDelete(r.id, r.title)} className="btn btn-danger btn-sm">
                      Delete
                    </button>
                  </div>
                  <p style={{ fontSize: "0.8125rem", color: "var(--text-secondary)", margin: "0 0 12px 0", lineHeight: 1.5 }}>
                    {r.description}
                  </p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                    {(r.required_skills || []).map((s) => (
                      <span key={s} className="badge badge-neutral" style={{ fontSize: "0.75rem" }}>{s}</span>
                    ))}
                  </div>
                </div>
                <div style={{ paddingTop: "10px", borderTop: "1px solid var(--border-light)", display: "flex", justifyContent: "space-between", fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                  <span>💰 ₹{Math.round((r.avg_salary_min || 0) / 100000)} - {Math.round((r.avg_salary_max || 0) / 100000)} LPA</span>
                  <span>📈 {r.growth_rate || "High"}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
