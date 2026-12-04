"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "../dashboard/dashboard.module.css";
import AdminSidebar from "@/components/AdminSidebar/AdminSidebar";
import UserProfileMenu from "@/components/UserProfileMenu/UserProfileMenu";
import { api } from "@/lib/api";

export default function AdminOverviewPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await api.adminGetAnalytics();
        if (active && res.success) {
          setAnalytics(res.data);
        }
      } catch (err) {
        if (active) setError(err.message || "Could not load platform analytics.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  const handleLogout = async () => {
    try { await api.logout(); } catch {}
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/login?message=You have been logged out successfully.");
  };

  return (
    <div className={styles.dashboard}>
      <AdminSidebar />

      <main className={styles.mainContent}>
        <header className={styles.topBar}>
          <div className={styles.pageHeader}>
            <h1 className={styles.pageTitle}>Admin Console 🛡️</h1>
            <p className={styles.pageSubtitle}>
              Platform-wide oversight for users, mentor assignments, career catalogs, opportunities, and learning resources
            </p>
          </div>
          <div className={styles.topBarActions}>
            <span className="badge badge-primary">Platform Admin</span>
            <UserProfileMenu user={{ firstName: "Platform", lastName: "Admin", role: "admin" }} fallbackName="Admin" />
          </div>
        </header>

        {error && (
          <div style={{ padding: "14px 18px", borderRadius: "var(--radius-md)", background: "var(--danger-50)", border: "1px solid var(--danger-200)", color: "var(--danger-600)", marginBottom: "20px", fontSize: "0.875rem" }}>
            ⚠️ {error}
          </div>
        )}

        {/* KPI Grid */}
        <section className={styles.statsGrid} aria-label="Platform Statistics">
          <Link href="/admin/users" className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: "linear-gradient(135deg, #eef2ff, #e0e7ff)" }}>👥</div>
            <div className={styles.statInfo}>
              <span className={styles.statValue}>
                {loading ? "…" : (analytics?.users?.students || 0) + (analytics?.users?.mentors || 0)}
              </span>
              <span className={styles.statLabel}>
                Students ({analytics?.users?.students || 0}) · Mentors ({analytics?.users?.mentors || 0})
              </span>
            </div>
          </Link>

          <Link href="/admin/careers" className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: "linear-gradient(135deg, #d1fae5, #a7f3d0)" }}>🎯</div>
            <div className={styles.statInfo}>
              <span className={styles.statValue}>{loading ? "…" : analytics?.careerRolesCount || 0}</span>
              <span className={styles.statLabel}>Career Roles Catalog</span>
            </div>
          </Link>

          <Link href="/admin/opportunities" className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: "linear-gradient(135deg, #fce7f3, #fbcfe8)" }}>💼</div>
            <div className={styles.statInfo}>
              <span className={styles.statValue}>{loading ? "…" : analytics?.opportunitiesCount || 0}</span>
              <span className={styles.statLabel}>Published Opportunities</span>
            </div>
          </Link>

          <Link href="/admin/learning" className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: "linear-gradient(135deg, #fef3c7, #fde68a)" }}>📚</div>
            <div className={styles.statInfo}>
              <span className={styles.statValue}>{loading ? "…" : analytics?.coursesCount || 0}</span>
              <span className={styles.statLabel}>Learning Courses</span>
            </div>
          </Link>
        </section>

        {/* Two-Column Overview */}
        <section className={styles.contentGrid}>
          <div className={styles.contentCard}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>Recent Platform Registrations</h2>
              <Link href="/admin/users" className={styles.cardActionLink}>Manage Users →</Link>
            </div>
            <div className={styles.careerList}>
              {loading ? (
                <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>Loading recent users…</p>
              ) : (analytics?.recentUsers || []).length > 0 ? (
                analytics.recentUsers.map((u) => (
                  <Link key={u.id} href="/admin/users" className={styles.careerItem}>
                    <span className={styles.careerEmoji}>{u.role === "mentor" ? "🧑‍🏫" : "🎓"}</span>
                    <div className={styles.careerInfo}>
                      <h3>{u.first_name} {u.last_name}</h3>
                      <p>{u.email}</p>
                    </div>
                    <span className={`badge ${u.role === "mentor" ? "badge-warning" : "badge-primary"}`}>
                      {u.role}
                    </span>
                  </Link>
                ))
              ) : (
                <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>No registered students or mentors yet.</p>
              )}
            </div>
          </div>

          <div className={styles.contentCard}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>Engagement & Applications</h2>
              <Link href="/admin/analytics" className={styles.cardActionLink}>Full Report →</Link>
            </div>
            <div className={styles.skillList}>
              <div className={styles.skillItem}>
                <span className={styles.skillName}>Average Student Profile Completeness</span>
                <span className="badge badge-primary">{analytics?.avgProfileCompleteness || 0}%</span>
              </div>
              <div className={styles.skillItem}>
                <span className={styles.skillName}>Generated Learning Roadmaps</span>
                <span className="badge badge-success">{analytics?.roadmapsCount || 0}</span>
              </div>
              <div className={styles.skillItem}>
                <span className={styles.skillName}>Resume ATS Scans (Avg Score)</span>
                <span className="badge badge-warning">
                  {analytics?.resumeScansCount || 0} ({analytics?.avgAtsScore || 0}%)
                </span>
              </div>
              <div className={styles.skillItem}>
                <span className={styles.skillName}>Total Opportunity Applications</span>
                <span className="badge badge-primary">{analytics?.applicationsCount || 0}</span>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
