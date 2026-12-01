"use client";
import { useEffect, useState } from "react";
import styles from "../../dashboard/dashboard.module.css";
import AdminSidebar from "@/components/AdminSidebar/AdminSidebar";
import { api } from "@/lib/api";

export default function AdminAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await api.adminGetAnalytics();
        if (active && res.success) setData(res.data);
      } catch (err) {
        if (active) setError(err.message || "Could not load analytics.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  return (
    <div className={styles.dashboard}>
      <AdminSidebar />

      <main className={styles.mainContent}>
        <header className={styles.topBar}>
          <div className={styles.pageHeader}>
            <h1 className={styles.pageTitle}>Platform Analytics & Reports 📊</h1>
            <p className={styles.pageSubtitle}>
              Monitor student engagement, profile completeness, ATS scores, learning roadmaps, and opportunity applications
            </p>
          </div>
        </header>

        {error && (
          <div style={{ padding: "12px 16px", borderRadius: "var(--radius-md)", background: "var(--danger-50)", border: "1px solid var(--danger-200)", color: "var(--danger-600)", marginBottom: "18px", fontSize: "0.875rem" }}>
            ⚠️ {error}
          </div>
        )}

        <section className={styles.statsGrid}>
          <div className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: "linear-gradient(135deg, #eef2ff, #e0e7ff)" }}>🎓</div>
            <div className={styles.statInfo}>
              <span className={styles.statValue}>{loading ? "…" : `${data?.avgProfileCompleteness || 0}%`}</span>
              <span className={styles.statLabel}>Avg Profile Completeness</span>
            </div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: "linear-gradient(135deg, #d1fae5, #a7f3d0)" }}>📄</div>
            <div className={styles.statInfo}>
              <span className={styles.statValue}>{loading ? "…" : `${data?.avgAtsScore || 0}%`}</span>
              <span className={styles.statLabel}>Avg Resume ATS Score ({data?.resumeScansCount || 0} scans)</span>
            </div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: "linear-gradient(135deg, #fef3c7, #fde68a)" }}>🗺️</div>
            <div className={styles.statInfo}>
              <span className={styles.statValue}>{loading ? "…" : data?.roadmapsCount || 0}</span>
              <span className={styles.statLabel}>Active Learning Roadmaps</span>
            </div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: "linear-gradient(135deg, #fce7f3, #fbcfe8)" }}>📨</div>
            <div className={styles.statInfo}>
              <span className={styles.statValue}>{loading ? "…" : data?.applicationsCount || 0}</span>
              <span className={styles.statLabel}>Opportunity Applications</span>
            </div>
          </div>
        </section>

        <div className={styles.contentCard}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>Recent Opportunity Applications</h2>
          </div>
          <div className={styles.skillList}>
            {loading ? (
              <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>Loading recent applications…</p>
            ) : (data?.recentApplications || []).length === 0 ? (
              <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>No student applications recorded yet.</p>
            ) : (
              data.recentApplications.map((app) => (
                <div key={app.id} className={styles.skillItem}>
                  <div>
                    <span className={styles.skillName}>{app.student_name}</span>
                    <span style={{ display: "block", fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                      Applied to {app.opportunity_title} at {app.company}
                    </span>
                  </div>
                  <span className="badge badge-primary">{app.status}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
