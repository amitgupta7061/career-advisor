"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "../dashboard/dashboard.module.css";
import MentorSidebar from "@/components/MentorSidebar/MentorSidebar";
import UserProfileMenu from "@/components/UserProfileMenu/UserProfileMenu";
import { api } from "@/lib/api";

export default function MentorDashboardPage() {
  const router = useRouter();
  const [user] = useState(() => {
    try {
      return typeof window === "undefined" ? null : JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [overview, setOverview] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await api.mentorGetOverview();
        if (active && res.success) setOverview(res.data);
      } catch (err) {
        if (active) setError(err.message || "Could not load mentor overview.");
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

  const displayName = user?.firstName || "Mentor";

  return (
    <div className={styles.dashboard}>
      <MentorSidebar />

      <main className={styles.mainContent}>
        <header className={styles.topBar}>
          <div className={styles.pageHeader}>
            <h1 className={styles.pageTitle}>Welcome, {displayName} 🧑‍🏫</h1>
            <p className={styles.pageSubtitle}>
              Review assigned students, monitor skill gaps & roadmaps, and provide personalized career guidance
            </p>
          </div>
          <div className={styles.topBarActions}>
            <span className="badge badge-warning">Mentor</span>
            <UserProfileMenu user={user} fallbackName="Mentor" />
          </div>
        </header>

        {error && (
          <div style={{ padding: "12px 16px", borderRadius: "var(--radius-md)", background: "var(--danger-50)", border: "1px solid var(--danger-200)", color: "var(--danger-600)", marginBottom: "20px", fontSize: "0.875rem" }}>
            ⚠️ {error}
          </div>
        )}

        <section className={styles.statsGrid}>
          <Link href="/mentor/students" className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: "linear-gradient(135deg, #eef2ff, #e0e7ff)" }}>🎓</div>
            <div className={styles.statInfo}>
              <span className={styles.statValue}>{loading ? "…" : overview?.assignedStudentsCount || 0}</span>
              <span className={styles.statLabel}>Assigned Students</span>
            </div>
          </Link>

          <Link href="/mentor/students" className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: "linear-gradient(135deg, #d1fae5, #a7f3d0)" }}>📈</div>
            <div className={styles.statInfo}>
              <span className={styles.statValue}>{loading ? "…" : `${overview?.avgProfileCompleteness || 0}%`}</span>
              <span className={styles.statLabel}>Avg Profile Completeness</span>
            </div>
          </Link>

          <Link href="/mentor/feedback" className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: "linear-gradient(135deg, #fef3c7, #fde68a)" }}>💬</div>
            <div className={styles.statInfo}>
              <span className={styles.statValue}>{loading ? "…" : overview?.totalFeedbackSent || 0}</span>
              <span className={styles.statLabel}>Feedback & Guidance Sent</span>
            </div>
          </Link>

          <Link href="/mentor/feedback" className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: "linear-gradient(135deg, #fce7f3, #fbcfe8)" }}>🎯</div>
            <div className={styles.statInfo}>
              <span className={styles.statValue}>Active</span>
              <span className={styles.statLabel}>Mentorship Status</span>
            </div>
          </Link>
        </section>

        <section className={styles.contentGrid}>
          <div className={styles.contentCard}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>Assigned Students</h2>
              <Link href="/mentor/students" className={styles.cardActionLink}>View All →</Link>
            </div>
            <div className={styles.careerList}>
              {loading ? (
                <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>Loading assigned students…</p>
              ) : (overview?.students || []).length === 0 ? (
                <div className={styles.emptyState}>
                  <div className={styles.emptyStateIcon}>👥</div>
                  <h3 className={styles.emptyStateTitle}>No Students Assigned Yet</h3>
                  <p className={styles.emptyStateText}>
                    An administrator can assign students to you from the Admin Users & Mentors console.
                  </p>
                </div>
              ) : (
                overview.students.map((s) => (
                  <Link key={s.id} href={`/mentor/students/${s.id}`} className={styles.careerItem}>
                    <span className={styles.careerEmoji}>🎓</span>
                    <div className={styles.careerInfo}>
                      <h3>{s.first_name} {s.last_name}</h3>
                      <p>{s.email}</p>
                    </div>
                    <span className={styles.careerScoreBadge}>{s.profile_completeness}% Profile</span>
                  </Link>
                ))
              )}
            </div>
          </div>

          <div className={styles.contentCard}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>Recent Guidance Sent</h2>
              <Link href="/mentor/feedback" className={styles.cardActionLink}>Send Feedback →</Link>
            </div>
            <div className={styles.skillList}>
              {loading ? (
                <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>Loading feedback history…</p>
              ) : (overview?.recentFeedback || []).length === 0 ? (
                <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>No feedback sent yet.</p>
              ) : (
                overview.recentFeedback.map((fb) => (
                  <div key={fb.id} className={styles.skillItem} style={{ alignItems: "flex-start", gap: "12px" }}>
                    <div>
                      <span className={styles.skillName}>{fb.student_name}</span>
                      <p style={{ margin: "2px 0 0 0", fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                        {fb.message}
                      </p>
                    </div>
                    <span className="badge badge-primary">{fb.category}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
