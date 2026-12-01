"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import styles from "../../dashboard/dashboard.module.css";
import MentorSidebar from "@/components/MentorSidebar/MentorSidebar";
import { api } from "@/lib/api";

export default function MentorStudentsPage() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await api.mentorGetStudents();
        if (active && res.success) setStudents(res.data || []);
      } catch (err) {
        if (active) setError(err.message || "Could not load assigned students.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  const filtered = students.filter((s) => {
    const q = search.toLowerCase();
    return `${s.first_name} ${s.last_name}`.toLowerCase().includes(q) || s.email.toLowerCase().includes(q);
  });

  return (
    <div className={styles.dashboard}>
      <MentorSidebar />

      <main className={styles.mainContent}>
        <header className={styles.topBar}>
          <div className={styles.pageHeader}>
            <h1 className={styles.pageTitle}>Assigned Students 🎓</h1>
            <p className={styles.pageSubtitle}>
              Inspect student profiles, skills, learning roadmaps, and resume readiness
            </p>
          </div>
        </header>

        {error && (
          <div style={{ padding: "12px 16px", borderRadius: "var(--radius-md)", background: "var(--danger-50)", border: "1px solid var(--danger-200)", color: "var(--danger-600)", marginBottom: "18px", fontSize: "0.875rem" }}>
            ⚠️ {error}
          </div>
        )}

        <div className={styles.filterBar}>
          <input
            type="text"
            placeholder="Search assigned students by name or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field"
            style={{ flex: 1, minWidth: "240px", maxWidth: "420px" }}
          />
        </div>

        <div className={styles.cardsGrid}>
          {loading ? (
            <p style={{ color: "var(--text-secondary)" }}>Loading assigned students…</p>
          ) : filtered.length === 0 ? (
            <div className="card" style={{ padding: "32px", textAlign: "center" }}>
              <p style={{ color: "var(--text-secondary)" }}>No assigned students found.</p>
            </div>
          ) : (
            filtered.map((s) => (
              <div key={s.id} className="card" style={{ padding: "22px", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "14px" }}>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px", marginBottom: "8px" }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: "1.0625rem", fontWeight: 700 }}>
                        {s.first_name} {s.last_name}
                      </h3>
                      <span style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>{s.email}</span>
                    </div>
                    <span className="badge badge-primary">{s.profile_completeness}% Complete</span>
                  </div>
                  {s.bio && (
                    <p style={{ fontSize: "0.8125rem", color: "var(--text-secondary)", margin: "8px 0 12px 0", lineHeight: 1.4 }}>
                      {s.bio.slice(0, 110)}{s.bio.length > 110 ? "…" : ""}
                    </p>
                  )}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                    <span className="badge badge-neutral">{s.skills_count || 0} Skills</span>
                    <span className="badge badge-neutral">{s.projects_count || 0} Projects</span>
                    <span className="badge badge-neutral">{s.roadmaps_count || 0} Roadmaps</span>
                    <span className="badge badge-success">
                      ATS: {s.latest_ats_score !== null && s.latest_ats_score !== undefined ? `${s.latest_ats_score}%` : "N/A"}
                    </span>
                  </div>
                </div>
                <div style={{ paddingTop: "12px", borderTop: "1px solid var(--border-light)" }}>
                  <Link href={`/mentor/students/${s.id}`} className="btn btn-primary btn-sm" style={{ width: "100%" }}>
                    View Profile & Send Guidance →
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
