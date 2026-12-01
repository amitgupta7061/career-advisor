"use client";
import { useEffect, useState } from "react";
import styles from "../dashboard.module.css";
import DashboardSidebar from "@/components/DashboardSidebar/DashboardSidebar";
import { api } from "@/lib/api";

export default function OpportunitiesPage() {
  const [opportunities, setOpportunities] = useState([]);
  const [activeTab, setActiveTab] = useState("all");
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showAdminForm, setShowAdminForm] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [isAdmin] = useState(() => {
    try {
      if (typeof window === "undefined") return false;
      const u = JSON.parse(localStorage.getItem("user") || "null");
      return u?.role === "admin";
    } catch {
      return false;
    }
  });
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
    let isCurrent = true;
    async function loadOpportunities() {
      const results = await Promise.allSettled(
        isAdmin
          ? [api.getOpportunities()]
          : [
              api.getOpportunities(),
              api.getMatchingOpportunities(),
              api.getBookmarks(),
              api.getUserApplications(),
            ]
      );
      if (!isCurrent) return;
      const opportunityResult = results[0];
      if (opportunityResult.status === "rejected") {
        setError(opportunityResult.reason.message || "Could not load opportunities.");
        setLoading(false);
        return;
      }
      const matchItems = !isAdmin && results[1]?.status === "fulfilled" ? results[1].value.data || [] : [];
      const bookmarkItems = !isAdmin && results[2]?.status === "fulfilled" ? results[2].value.data || [] : [];
      const applicationItems = !isAdmin && results[3]?.status === "fulfilled" ? results[3].value.data || [] : [];
      const matchById = new Map(matchItems.map((item) => [item.id, item.matchScore]));
      const bookmarkedIds = new Set(bookmarkItems.map((item) => item.id));
      const appByOppId = new Map(applicationItems.map((item) => [item.opportunity_id, item]));
      const mapped = (opportunityResult.value.data || []).map((item) => {
        const appRecord = appByOppId.get(item.id);
        return {
          id: item.id,
          title: item.title,
          company: item.company,
          type: item.opportunity_type,
          location: item.location,
          isRemote: item.is_remote,
          stipend: item.stipend_or_ctc || "Compensation not listed",
          skills: item.required_skills || [],
          matchScore: matchById.get(item.id) || 0,
          deadline: item.deadline ? new Date(item.deadline).toLocaleDateString() : "Not listed",
          applyUrl: item.apply_url,
          bookmarked: bookmarkedIds.has(item.id),
          applied: Boolean(appRecord),
          applicationId: appRecord?.id || null,
          applicationStatus: appRecord?.status || null,
          appliedAt: appRecord?.applied_at ? new Date(appRecord.applied_at).toLocaleDateString() : null,
        };
      });
      setOpportunities(mapped);
      setLoading(false);
    }
    loadOpportunities();
    return () => { isCurrent = false; };
  }, [isAdmin]);

  async function toggleBookmark(id) {
    const item = opportunities.find((opportunity) => opportunity.id === id);
    if (!item) return;
    setError("");
    try {
      if (item.bookmarked) await api.unbookmarkOpportunity(id);
      else await api.bookmarkOpportunity(id);
      setOpportunities((prev) =>
        prev.map((opportunity) =>
          opportunity.id === id ? { ...opportunity, bookmarked: !item.bookmarked } : opportunity
        )
      );
    } catch (actionError) {
      setError(actionError.message || "Could not update bookmark.");
    }
  }

  async function markApplied(id) {
    setError("");
    try {
      const res = await api.applyOpportunity(id);
      const appData = res.data;
      setOpportunities((prev) =>
        prev.map((opportunity) =>
          opportunity.id === id
            ? {
                ...opportunity,
                applied: true,
                applicationId: appData?.id || opportunity.applicationId,
                applicationStatus: appData?.status || "applied",
                appliedAt: new Date().toLocaleDateString(),
              }
            : opportunity
        )
      );
    } catch (actionError) {
      setError(actionError.message || "Could not track this application.");
    }
  }

  async function handleStatusChange(opportunityId, applicationId, newStatus) {
    if (!applicationId) return;
    setError("");
    setNotice("");
    try {
      const res = await api.updateApplicationStatus(applicationId, { status: newStatus });
      if (res.success) {
        setOpportunities((prev) =>
          prev.map((opp) =>
            opp.id === opportunityId ? { ...opp, applicationStatus: newStatus } : opp
          )
        );
        setNotice(`Application status updated to "${newStatus.replace("_", " ")}".`);
      }
    } catch (err) {
      setError(err.message || "Could not update application status.");
    }
  }

  async function handlePublishOpportunity(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    setPublishing(true);
    try {
      const res = await api.createOpportunity({
        ...newOpp,
        requiredSkills: newOpp.requiredSkills.split(",").map((s) => s.trim()).filter(Boolean),
      });
      if (res.success && res.data) {
        const item = res.data;
        const created = {
          id: item.id,
          title: item.title,
          company: item.company,
          type: item.opportunity_type,
          location: item.location,
          isRemote: item.is_remote,
          stipend: item.stipend_or_ctc || "Compensation not listed",
          skills: item.required_skills || [],
          matchScore: 0,
          deadline: item.deadline ? new Date(item.deadline).toLocaleDateString() : "Not listed",
          applyUrl: item.apply_url,
          bookmarked: false,
          applied: false,
        };
        setOpportunities((prev) => [created, ...prev]);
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
        setShowAdminForm(false);
        setNotice(`Opportunity "${created.title}" published successfully!`);
      }
    } catch (err) {
      setError(err.message || "Failed to publish opportunity.");
    } finally {
      setPublishing(false);
    }
  }

  async function handleDeleteOpportunity(id) {
    setError("");
    setNotice("");
    try {
      const res = await api.deleteOpportunity(id);
      if (res.success) {
        setOpportunities((prev) => prev.filter((o) => o.id !== id));
        setNotice("Opportunity removed.");
      }
    } catch (err) {
      setError(err.message || "Failed to delete opportunity.");
    }
  }

  const filtered = opportunities.filter((opportunity) => {
    const matchesTab =
      activeTab === "all" ||
      (activeTab === "applied" && opportunity.applied) ||
      (activeTab === "bookmarked" && opportunity.bookmarked) ||
      opportunity.type === activeTab;
    const matchesRemote = !remoteOnly || opportunity.isRemote;
    const query = search.toLowerCase();
    const matchesSearch =
      opportunity.title.toLowerCase().includes(query) ||
      opportunity.company.toLowerCase().includes(query) ||
      opportunity.skills.some((skill) => skill.toLowerCase().includes(query));
    return matchesTab && matchesRemote && matchesSearch;
  });

  return (
    <div className={styles.dashboard}>
      <DashboardSidebar />

      <main className={styles.mainContent}>
        <header className={styles.topBar}>
          <div className={styles.pageHeader}>
            <h1 className={styles.pageTitle}>
              {isAdmin ? "Manage Opportunities 💼" : "Opportunities & Internships 💼"}
            </h1>
            <p className={styles.pageSubtitle}>
              {isAdmin
                ? "Publish, review, and remove jobs, internships, hackathons, and scholarships across the platform"
                : "Curated jobs, tech internships, hackathons, and scholarships matched with your profile"}
            </p>
          </div>
          {isAdmin && (
            <div className={styles.topBarActions}>
              <span className="badge badge-primary">🛡️ Admin Mode</span>
              <button
                onClick={() => setShowAdminForm(!showAdminForm)}
                className="btn btn-primary btn-sm"
              >
                {showAdminForm ? "Close Form" : "+ Post Opportunity"}
              </button>
            </div>
          )}
        </header>

        {notice && (
          <div style={{ padding: "12px 16px", borderRadius: "var(--radius-md)", background: "var(--success-50)", border: "1px solid var(--success-200)", color: "var(--success-700)", marginBottom: "20px", fontSize: "0.875rem", fontWeight: 500 }}>
            ✅ {notice}
          </div>
        )}

        {/* Admin: Post New Opportunity Panel */}
        {isAdmin && showAdminForm && (
          <div className="card" style={{ padding: "24px", marginBottom: "24px", border: "1.5px solid var(--primary-200)" }}>
            <h3 style={{ margin: "0 0 16px 0", fontSize: "1.125rem", color: "var(--text-primary)", fontWeight: 700 }}>
              📢 Publish New Opportunity (Admin)
            </h3>
            <form onSubmit={handlePublishOpportunity} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: "14px" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Role / Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Backend Engineer Intern"
                  value={newOpp.title}
                  onChange={(e) => setNewOpp({ ...newOpp, title: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Company / Organization *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Razorpay"
                  value={newOpp.company}
                  onChange={(e) => setNewOpp({ ...newOpp, company: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Type</label>
                <select
                  value={newOpp.opportunityType}
                  onChange={(e) => setNewOpp({ ...newOpp, opportunityType: e.target.value })}
                  className="input-field"
                >
                  <option value="internship">Internship</option>
                  <option value="job">Full-Time Job</option>
                  <option value="hackathon">Hackathon</option>
                  <option value="scholarship">Scholarship</option>
                </select>
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Location</label>
                <input
                  type="text"
                  placeholder="e.g. Bengaluru, Karnataka"
                  value={newOpp.location}
                  onChange={(e) => setNewOpp({ ...newOpp, location: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Stipend / CTC</label>
                <input
                  type="text"
                  placeholder="e.g. ₹60,000 / month or 14 LPA"
                  value={newOpp.stipendOrCtc}
                  onChange={(e) => setNewOpp({ ...newOpp, stipendOrCtc: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Apply URL *</label>
                <input
                  type="url"
                  required
                  placeholder="https://company.com/careers"
                  value={newOpp.applyUrl}
                  onChange={(e) => setNewOpp({ ...newOpp, applyUrl: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Required Skills (comma-separated)</label>
                <input
                  type="text"
                  placeholder="e.g. Node.js, React, PostgreSQL"
                  value={newOpp.requiredSkills}
                  onChange={(e) => setNewOpp({ ...newOpp, requiredSkills: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Deadline</label>
                <input
                  type="date"
                  value={newOpp.deadline}
                  onChange={(e) => setNewOpp({ ...newOpp, deadline: e.target.value })}
                  className="input-field"
                />
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Description</label>
                <textarea
                  rows={2}
                  placeholder="Brief role responsibilities and eligibility..."
                  value={newOpp.description}
                  onChange={(e) => setNewOpp({ ...newOpp, description: e.target.value })}
                  className="input-field"
                />
              </div>
              <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.875rem", color: "var(--text-secondary)", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={newOpp.isRemote}
                    onChange={(e) => setNewOpp({ ...newOpp, isRemote: e.target.checked })}
                    style={{ width: "16px", height: "16px", accentColor: "var(--primary-600)" }}
                  />
                  Remote Eligible
                </label>
                <button type="submit" disabled={publishing} className="btn btn-primary">
                  {publishing ? "Publishing…" : "Publish Opportunity"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Filters and Controls */}
        <div className={styles.filterBar}>
          <input
            type="text"
            placeholder="Search by role, company, or skill (e.g. React, Python)…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field"
            style={{ flex: 1, minWidth: "260px", maxWidth: "440px" }}
          />

          <div className={styles.pillsScroll}>
            {[
              { id: "all", label: "All Opportunities" },
              { id: "internship", label: "Internships" },
              { id: "job", label: "Full-Time Jobs" },
              { id: "hackathon", label: "Hackathons" },
              { id: "scholarship", label: "Scholarships" },
              ...(!isAdmin
                ? [
                    { id: "applied", label: "My Applications" },
                    { id: "bookmarked", label: "Saved" },
                  ]
                : []),
            ].map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`btn btn-sm ${isSelected ? "btn-primary" : "btn-outline"}`}
                  style={{ borderRadius: "var(--radius-full)" }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.875rem", color: "var(--text-secondary)", cursor: "pointer", userSelect: "none" }}>
            <input
              type="checkbox"
              checked={remoteOnly}
              onChange={(e) => setRemoteOnly(e.target.checked)}
              style={{ width: "16px", height: "16px", accentColor: "var(--primary-600)" }}
            />
            <span>Remote Only 🌐</span>
          </label>
        </div>

        {error && (
          <div style={{ padding: "14px 18px", borderRadius: "var(--radius-md)", background: "var(--danger-50)", color: "var(--danger-600)", border: "1px solid var(--danger-200)", marginBottom: "20px", fontSize: "0.875rem" }}>
            ⚠️ {error}
          </div>
        )}

        {loading && (
          <div className="card" style={{ padding: "32px", textAlign: "center" }}>
            <span className="spinner" style={{ color: "var(--primary-600)", marginBottom: "8px" }} />
            <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>Loading personalized opportunities…</p>
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div className="card" style={{ padding: "40px 20px", textAlign: "center" }}>
            <div style={{ fontSize: "2.5rem", marginBottom: "12px" }}>🔍</div>
            <h3 style={{ fontSize: "1.125rem", color: "var(--text-primary)", fontWeight: 700, marginBottom: "6px" }}>
              No Opportunities Match Your Filter
            </h3>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem", maxWidth: "360px", margin: "0 auto" }}>
              Try adjusting your search query, selecting &ldquo;All Opportunities&rdquo;, or unchecking remote-only.
            </p>
          </div>
        )}

        {/* Opportunities Responsive Grid */}
        <div className={styles.cardsGrid}>
          {filtered.map((item) => (
            <div
              key={item.id}
              className="card"
              style={{
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "16px",
              }}
            >
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "12px", gap: "10px" }}>
                  <div>
                    <span
                      className={`badge ${
                        item.type === "internship"
                          ? "badge-primary"
                          : item.type === "hackathon"
                          ? "badge-warning"
                          : item.type === "scholarship"
                          ? "badge-danger"
                          : "badge-success"
                      }`}
                      style={{ marginBottom: "8px" }}
                    >
                      {item.type}
                    </span>
                    <h3 style={{ margin: "2px 0", fontSize: "1.0625rem", color: "var(--text-primary)", fontWeight: 700 }}>
                      {item.title}
                    </h3>
                    <span style={{ fontSize: "0.875rem", color: "var(--text-secondary)", fontWeight: 500 }}>
                      {item.company}
                    </span>
                  </div>
                  {!isAdmin && (
                    <button
                      onClick={() => toggleBookmark(item.id)}
                      style={{
                        background: "none",
                        border: "none",
                        fontSize: "1.375rem",
                        cursor: "pointer",
                        padding: "4px",
                        color: item.bookmarked ? "var(--warning-500)" : "var(--neutral-400)",
                        lineHeight: 1,
                      }}
                      title={item.bookmarked ? "Remove Bookmark" : "Save Opportunity"}
                      aria-label={item.bookmarked ? "Remove Bookmark" : "Save Opportunity"}
                    >
                      {item.bookmarked ? "★" : "☆"}
                    </button>
                  )}
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "14px" }}>
                  <span>📍 {item.location} {item.isRemote && "(Remote)"}</span>
                  <span>⏳ Deadline: {item.deadline}</span>
                </div>

                <div style={{ marginBottom: "16px" }}>
                  <div style={{ fontSize: "1rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "10px" }}>
                    💰 {item.stipend}
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                    {item.skills.map((s) => (
                      <span key={s} className="badge badge-neutral" style={{ fontSize: "0.75rem" }}>
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action Footer */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "14px", borderTop: "1px solid var(--border-light)", flexWrap: "wrap", gap: "10px" }}>
                <div>
                  {isAdmin ? (
                    <span className="badge badge-neutral">Published Listing</span>
                  ) : item.matchScore > 0 ? (
                    <span className="badge badge-primary">
                      {item.matchScore}% Match
                    </span>
                  ) : (
                    <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>Open Application</span>
                  )}
                </div>

                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  {isAdmin ? (
                    <>
                      <button
                        onClick={() => handleDeleteOpportunity(item.id)}
                        className="btn btn-danger btn-sm"
                        title="Delete opportunity (Admin)"
                      >
                        Delete
                      </button>
                      <a
                        href={item.applyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-outline btn-sm"
                      >
                        View Link ↗
                      </a>
                    </>
                  ) : (
                    <>
                      {item.applied && item.applicationId ? (
                        <select
                          value={item.applicationStatus || "applied"}
                          onChange={(e) => handleStatusChange(item.id, item.applicationId, e.target.value)}
                          className="input-field"
                          style={{ width: "auto", padding: "5px 10px", fontSize: "0.75rem", fontWeight: 600 }}
                          aria-label={`Application status for ${item.title}`}
                        >
                          <option value="applied">Applied ✓</option>
                          <option value="in_review">In Review</option>
                          <option value="interviewing">Interviewing</option>
                          <option value="offered">Offered 🎉</option>
                          <option value="rejected">Rejected</option>
                        </select>
                      ) : (
                        <button
                          onClick={() => markApplied(item.id)}
                          disabled={item.applied}
                          className={`btn btn-sm ${item.applied ? "btn-outline" : "btn-secondary"}`}
                        >
                          {item.applied ? "Applied ✓" : "Track as Applied"}
                        </button>
                      )}
                      <a
                        href={item.applyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary btn-sm"
                      >
                        Apply ↗
                      </a>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
