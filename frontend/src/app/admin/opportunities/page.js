"use client";
import { useEffect, useState } from "react";
import styles from "../../dashboard/dashboard.module.css";
import AdminSidebar from "@/components/AdminSidebar/AdminSidebar";
import { api } from "@/lib/api";

export default function AdminOpportunitiesPage() {
  const [opportunities, setOpportunities] = useState([]);
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [newOpp, setNewOpp] = useState({
    title: "",
    company: "",
    opportunityType: "internship",
    location: "",
    isRemote: false,
    experienceLevel: "fresher",
    stipendOrCtc: "",
    requiredSkills: "",
    applyUrl: "",
    deadline: "",
    description: "",
  });

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await api.getOpportunities();
        if (active && res.success) {
          setOpportunities(res.data || []);
        }
      } catch (err) {
        if (active) setError(err.message || "Could not load opportunities.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  async function handlePublish(e) {
    e.preventDefault();
    setPublishing(true);
    setError("");
    setNotice("");
    try {
      const res = await api.createOpportunity({
        ...newOpp,
        requiredSkills: newOpp.requiredSkills.split(",").map((s) => s.trim()).filter(Boolean),
      });
      if (res.success && res.data) {
        setOpportunities((prev) => [res.data, ...prev]);
        setNewOpp({
          title: "",
          company: "",
          opportunityType: "internship",
          location: "",
          isRemote: false,
          experienceLevel: "fresher",
          stipendOrCtc: "",
          requiredSkills: "",
          applyUrl: "",
          deadline: "",
          description: "",
        });
        setShowForm(false);
        setNotice(`Opportunity "${res.data.title}" published successfully!`);
      }
    } catch (err) {
      setError(err.message || "Failed to publish opportunity.");
    } finally {
      setPublishing(false);
    }
  }

  async function handleDelete(id, title) {
    setError("");
    setNotice("");
    try {
      const res = await api.deleteOpportunity(id);
      if (res.success) {
        setOpportunities((prev) => prev.filter((o) => o.id !== id));
        setNotice(`Deleted "${title}".`);
      }
    } catch (err) {
      setError(err.message || "Failed to delete opportunity.");
    }
  }

  const filtered = opportunities.filter((item) => {
    const matchTab = activeTab === "all" || item.opportunity_type === activeTab;
    const q = search.toLowerCase();
    const matchSearch =
      item.title.toLowerCase().includes(q) ||
      item.company.toLowerCase().includes(q) ||
      (item.required_skills || []).some((s) => s.toLowerCase().includes(q));
    return matchTab && matchSearch;
  });

  return (
    <div className={styles.dashboard}>
      <AdminSidebar />

      <main className={styles.mainContent}>
        <header className={styles.topBar}>
          <div className={styles.pageHeader}>
            <h1 className={styles.pageTitle}>Manage Opportunities 💼</h1>
            <p className={styles.pageSubtitle}>
              Publish, review, and remove jobs, internships, hackathons, and scholarships for students
            </p>
          </div>
          <div className={styles.topBarActions}>
            <button onClick={() => setShowForm(!showForm)} className="btn btn-primary btn-sm">
              {showForm ? "Close Form" : "+ Post Opportunity"}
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
          <div className="card" style={{ padding: "24px", marginBottom: "24px", border: "1.5px solid var(--primary-200)" }}>
            <h3 style={{ margin: "0 0 16px 0", fontSize: "1.125rem", fontWeight: 700 }}>
              📢 Publish New Opportunity
            </h3>
            <form onSubmit={handlePublish} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: "14px" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Role / Title *</label>
                <input type="text" required placeholder="e.g. Backend Engineer Intern" value={newOpp.title} onChange={(e) => setNewOpp({ ...newOpp, title: e.target.value })} className="input-field" />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Company / Organization *</label>
                <input type="text" required placeholder="e.g. Razorpay" value={newOpp.company} onChange={(e) => setNewOpp({ ...newOpp, company: e.target.value })} className="input-field" />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Type</label>
                <select value={newOpp.opportunityType} onChange={(e) => setNewOpp({ ...newOpp, opportunityType: e.target.value })} className="input-field">
                  <option value="internship">Internship</option>
                  <option value="job">Full-Time Job</option>
                  <option value="hackathon">Hackathon</option>
                  <option value="scholarship">Scholarship</option>
                </select>
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Location</label>
                <input type="text" placeholder="e.g. Bengaluru, Karnataka" value={newOpp.location} onChange={(e) => setNewOpp({ ...newOpp, location: e.target.value })} className="input-field" />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Stipend / CTC</label>
                <input type="text" placeholder="e.g. ₹60,000 / month or 14 LPA" value={newOpp.stipendOrCtc} onChange={(e) => setNewOpp({ ...newOpp, stipendOrCtc: e.target.value })} className="input-field" />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Apply URL *</label>
                <input type="url" required placeholder="https://company.com/careers" value={newOpp.applyUrl} onChange={(e) => setNewOpp({ ...newOpp, applyUrl: e.target.value })} className="input-field" />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Required Skills (comma-separated)</label>
                <input type="text" placeholder="e.g. Node.js, React, PostgreSQL" value={newOpp.requiredSkills} onChange={(e) => setNewOpp({ ...newOpp, requiredSkills: e.target.value })} className="input-field" />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Deadline</label>
                <input type="date" value={newOpp.deadline} onChange={(e) => setNewOpp({ ...newOpp, deadline: e.target.value })} className="input-field" />
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Description</label>
                <textarea rows={2} value={newOpp.description} onChange={(e) => setNewOpp({ ...newOpp, description: e.target.value })} className="input-field" />
              </div>
              <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.875rem", color: "var(--text-secondary)", cursor: "pointer" }}>
                  <input type="checkbox" checked={newOpp.isRemote} onChange={(e) => setNewOpp({ ...newOpp, isRemote: e.target.checked })} style={{ width: "16px", height: "16px" }} />
                  Remote Eligible
                </label>
                <button type="submit" disabled={publishing} className="btn btn-primary">
                  {publishing ? "Publishing…" : "Publish Opportunity"}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className={styles.filterBar}>
          <input
            type="text"
            placeholder="Search by title, company, or skill…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field"
            style={{ flex: 1, minWidth: "240px", maxWidth: "400px" }}
          />
          <div className={styles.pillsScroll}>
            {["all", "internship", "job", "hackathon", "scholarship"].map((t) => (
              <button
                key={t}
                onClick={() => setActiveTab(t)}
                className={`btn btn-sm ${activeTab === t ? "btn-primary" : "btn-outline"}`}
                style={{ borderRadius: "var(--radius-full)", textTransform: "capitalize" }}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.cardsGrid}>
          {loading ? (
            <p style={{ color: "var(--text-secondary)" }}>Loading opportunities…</p>
          ) : (
            filtered.map((item) => (
              <div key={item.id} className="card" style={{ padding: "22px", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "14px" }}>
                <div>
                  <span className="badge badge-primary" style={{ marginBottom: "8px" }}>{item.opportunity_type}</span>
                  <h3 style={{ margin: "2px 0", fontSize: "1.0625rem", fontWeight: 700 }}>{item.title}</h3>
                  <p style={{ margin: "0 0 10px 0", fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                    {item.company} · {item.location} {item.is_remote ? "(Remote)" : ""}
                  </p>
                  <div style={{ fontSize: "0.9375rem", fontWeight: 700, marginBottom: "10px" }}>
                    💰 {item.stipend_or_ctc || "Compensation not listed"}
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                    {(item.required_skills || []).map((s) => (
                      <span key={s} className="badge badge-neutral" style={{ fontSize: "0.75rem" }}>{s}</span>
                    ))}
                  </div>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "12px", borderTop: "1px solid var(--border-light)" }}>
                  <a href={item.apply_url} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
                    View Link ↗
                  </a>
                  <button onClick={() => handleDelete(item.id, item.title)} className="btn btn-danger btn-sm">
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
