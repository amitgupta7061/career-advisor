"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./dashboard.module.css";
import DashboardSidebar from "@/components/DashboardSidebar/DashboardSidebar";
import { api } from "@/lib/api";

export default function DashboardPage() {
  const router = useRouter();
  const [user] = useState(() => {
    try {
      return typeof window === "undefined" ? null : JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState({
    roleCount: 0,
    skillGaps: [],
    recommendations: [],
    opportunitiesCount: 0,
    opportunitiesList: [],
    resumeScore: null,
  });
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("token");
      if (!token) {
        router.push("/login?message=Please log in or create an account first to access your personalized dashboard.");
      }
    }
  }, [router]);

  useEffect(() => {
    let isCurrent = true;
    async function loadDashboardData() {
      setLoading(true);
      try {
        if (isAdmin) {
          const results = await Promise.allSettled([
            api.getCareerRoles(),
            api.getOpportunities(),
          ]);
          if (!isCurrent) return;
          const opps = results[1].status === "fulfilled" ? results[1].value.data || [] : [];
          setDashboardData({
            roleCount: results[0].status === "fulfilled" ? (results[0].value.data || []).length : 0,
            recommendations: [],
            skillGaps: [],
            opportunitiesCount: opps.length,
            opportunitiesList: opps,
            resumeScore: null,
          });
          return;
        }

        const results = await Promise.allSettled([
          api.getCareerRoles(),
          api.getLatestRecommendations(),
          api.getSkillGaps(),
          api.getOpportunities(),
          api.getResumeHistory(),
          api.getMyMentorFeedback(),
        ]);
        if (!isCurrent) return;

        // Normalize recommendations from DB or auto-generate if none saved yet
        let rawRecs = results[1].status === "fulfilled" ? results[1].value.data || [] : [];
        if (rawRecs.length === 0) {
          try {
            const genRes = await api.getRecommendations({});
            if (isCurrent && genRes.success && genRes.data?.recommendedRoles) {
              rawRecs = genRes.data.recommendedRoles;
            }
          } catch {
            // User may not have added skills yet
          }
        }

        const normalizedRecs = rawRecs
          .map((r) => ({
            roleId: r.role_id || r.slug || r.roleTitle || r.title,
            title: r.role_title || r.roleTitle || r.title,
            matchScore: Math.round(Number(r.match_score ?? r.suitabilityScore ?? r.matchScore ?? 0)),
            demandLevel: r.demand_level || r.marketOutlook || r.demandLevel || "High Demand",
          }))
          .filter((r) => r.title)
          .sort((a, b) => b.matchScore - a.matchScore);

        // Deduplicate skill gaps by skill_name (case-insensitive) and exclude completed gaps
        const rawGaps = results[2].status === "fulfilled" ? results[2].value.data || [] : [];
        const priorityRank = { critical: 1, high: 2, medium: 3, low: 4 };
        const uniqueGapsMap = new Map();
        for (const gap of rawGaps) {
          if (gap.status === "completed") continue;
          const key = (gap.skill_name || "").trim().toLowerCase();
          if (!key) continue;
          const existing = uniqueGapsMap.get(key);
          const currentRank = priorityRank[(gap.priority || "medium").toLowerCase()] || 3;
          const existingRank = existing ? (priorityRank[(existing.priority || "medium").toLowerCase()] || 3) : 99;
          if (!existing || currentRank < existingRank) {
            uniqueGapsMap.set(key, gap);
          }
        }
        const uniqueGaps = Array.from(uniqueGapsMap.values()).sort((a, b) => {
          const rankA = priorityRank[(a.priority || "medium").toLowerCase()] || 3;
          const rankB = priorityRank[(b.priority || "medium").toLowerCase()] || 3;
          return rankA - rankB;
        });

        setDashboardData({
          roleCount: results[0].status === "fulfilled" ? (results[0].value.data || []).length : 0,
          recommendations: normalizedRecs,
          skillGaps: uniqueGaps,
          opportunitiesCount: results[3].status === "fulfilled" ? results[3].value.count || 0 : 0,
          resumeScore: results[4].status === "fulfilled" ? results[4].value.data?.[0]?.ats_score ?? null : null,
          mentorFeedback: results[5].status === "fulfilled" ? results[5].value.data || [] : [],
        });
      } finally {
        if (isCurrent) setLoading(false);
      }
    }
    loadDashboardData();
    return () => { isCurrent = false; };
  }, [isAdmin]);

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // Clear local session even when network unreachable
    }
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      router.push("/login?message=You have been logged out successfully.");
    }
  };

  const displayName = user?.firstName ? `${user.firstName}` : "Student";
  const fullName = user?.firstName ? `${user.firstName} ${user.lastName || ""}`.trim() : "Student";
  const initials = user?.firstName
    ? `${user.firstName[0]}${user?.lastName ? user.lastName[0] : ""}`.toUpperCase()
    : "PF";

  return (
    <div className={styles.dashboard}>
      <DashboardSidebar />

      <main className={styles.mainContent}>
        <header className={styles.topBar}>
          <div className={styles.pageHeader}>
            <h1 className={styles.pageTitle}>
              {isAdmin ? "Admin Console 🛡️" : `Welcome back, ${displayName}! 👋`}
            </h1>
            <p className={styles.pageSubtitle}>
              {isAdmin
                ? "Manage platform opportunities, jobs, internships, hackathons, and scholarships"
                : "Here is your unified AI career progress, skill gaps, and active recommendations"}
            </p>
          </div>
          <div className={styles.topBarActions}>
            <div className={styles.userBadge}>
              <div className={styles.avatar}>{initials}</div>
              <span className={styles.userName}>{fullName}</span>
            </div>
            <button
              onClick={handleLogout}
              className="btn btn-outline btn-sm"
              title="Log out of your account"
            >
              Log Out ↪
            </button>
          </div>
        </header>

        {isAdmin ? (
          <>
            {/* Admin KPI Grid */}
            <section className={styles.statsGrid} aria-label="Admin Platform Metrics">
              <Link href="/dashboard/opportunities" className={styles.statCard}>
                <div className={styles.statIcon} style={{ background: "linear-gradient(135deg, #eef2ff, #e0e7ff)" }}>💼</div>
                <div className={styles.statInfo}>
                  <span className={styles.statValue}>{loading ? "…" : dashboardData.opportunitiesCount}</span>
                  <span className={styles.statLabel}>Total Opportunities</span>
                </div>
              </Link>
              <Link href="/dashboard/opportunities" className={styles.statCard}>
                <div className={styles.statIcon} style={{ background: "linear-gradient(135deg, #d1fae5, #a7f3d0)" }}>🏢</div>
                <div className={styles.statInfo}>
                  <span className={styles.statValue}>
                    {loading ? "…" : dashboardData.opportunitiesList.filter((o) => o.opportunity_type === "job" || o.opportunity_type === "internship").length}
                  </span>
                  <span className={styles.statLabel}>Jobs & Internships</span>
                </div>
              </Link>
              <Link href="/dashboard/opportunities" className={styles.statCard}>
                <div className={styles.statIcon} style={{ background: "linear-gradient(135deg, #fef3c7, #fde68a)" }}>🏆</div>
                <div className={styles.statInfo}>
                  <span className={styles.statValue}>
                    {loading ? "…" : dashboardData.opportunitiesList.filter((o) => o.opportunity_type === "hackathon" || o.opportunity_type === "scholarship").length}
                  </span>
                  <span className={styles.statLabel}>Hackathons & Scholarships</span>
                </div>
              </Link>
              <div className={styles.statCard}>
                <div className={styles.statIcon} style={{ background: "linear-gradient(135deg, #fce7f3, #fbcfe8)" }}>🎯</div>
                <div className={styles.statInfo}>
                  <span className={styles.statValue}>{loading ? "…" : dashboardData.roleCount}</span>
                  <span className={styles.statLabel}>Career Roles Catalog</span>
                </div>
              </div>
            </section>

            {/* Admin Content Grid */}
            <section className={styles.contentGrid}>
              <div className={styles.contentCard}>
                <div className={styles.cardHeader}>
                  <h2 className={styles.cardTitle}>Recent Published Opportunities</h2>
                  <Link href="/dashboard/opportunities" className={styles.cardActionLink}>
                    Manage All →
                  </Link>
                </div>
                <div className={styles.careerList}>
                  {loading ? (
                    <div className={styles.emptyState}>
                      <p className={styles.emptyStateText}>Loading opportunities…</p>
                    </div>
                  ) : dashboardData.opportunitiesList.length > 0 ? (
                    dashboardData.opportunitiesList.slice(0, 5).map((opp) => (
                      <Link key={opp.id} href="/dashboard/opportunities" className={styles.careerItem}>
                        <span className={styles.careerEmoji}>💼</span>
                        <div className={styles.careerInfo}>
                          <h3>{opp.title}</h3>
                          <p>{opp.company} · {opp.location || "Remote"}</p>
                        </div>
                        <span className="badge badge-primary">{opp.opportunity_type}</span>
                      </Link>
                    ))
                  ) : (
                    <div className={styles.emptyState}>
                      <p className={styles.emptyStateText}>No opportunities published yet.</p>
                    </div>
                  )}
                </div>
              </div>

              <div className={styles.contentCard}>
                <div className={styles.cardHeader}>
                  <h2 className={styles.cardTitle}>Admin Quick Actions</h2>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <p style={{ fontSize: "0.9375rem", color: "var(--text-secondary)", lineHeight: 1.6 }}>
                    You are signed in as <strong>Platform Admin</strong>. Use the Opportunities Manager to publish new jobs, internships, hackathons, or scholarships, or remove outdated listings.
                  </p>
                  <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginTop: "8px" }}>
                    <Link href="/dashboard/opportunities" className="btn btn-primary">
                      + Post / Manage Opportunities →
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          </>
        ) : (
          <>
        {/* Stats Grid */}
        <section className={styles.statsGrid} aria-label="Key Dashboard Metrics">
          <Link href="/dashboard/careers" className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: "linear-gradient(135deg, #eef2ff, #e0e7ff)" }}>🎯</div>
            <div className={styles.statInfo}>
              <span className={styles.statValue}>{loading ? "…" : dashboardData.roleCount}</span>
              <span className={styles.statLabel}>Target Career Paths</span>
            </div>
          </Link>
          <Link href="/dashboard/roadmap" className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: "linear-gradient(135deg, #fef3c7, #fde68a)" }}>📊</div>
            <div className={styles.statInfo}>
              <span className={styles.statValue}>{loading ? "…" : dashboardData.skillGaps.length}</span>
              <span className={styles.statLabel}>Skill Gaps to Close</span>
            </div>
          </Link>
          <Link href="/dashboard/resume" className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: "linear-gradient(135deg, #d1fae5, #a7f3d0)" }}>📄</div>
            <div className={styles.statInfo}>
              <span className={styles.statValue}>
                {loading ? "…" : dashboardData.resumeScore === null ? "—" : `${dashboardData.resumeScore}%`}
              </span>
              <span className={styles.statLabel}>Resume ATS Score</span>
            </div>
          </Link>
          <Link href="/dashboard/opportunities" className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: "linear-gradient(135deg, #fce7f3, #fbcfe8)" }}>💼</div>
            <div className={styles.statInfo}>
              <span className={styles.statValue}>{loading ? "…" : dashboardData.opportunitiesCount}</span>
              <span className={styles.statLabel}>Live Opportunities</span>
            </div>
          </Link>
        </section>

        {/* Content Grid */}
        <section className={styles.contentGrid}>
          {/* Career Recommendations Card */}
          <div className={styles.contentCard}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>Top Career Recommendations</h2>
              <Link href="/dashboard/careers" className={styles.cardActionLink}>
                Explore All →
              </Link>
            </div>
            <div className={styles.careerList}>
              {loading ? (
                <div className={styles.emptyState}>
                  <p className={styles.emptyStateText}>Analyzing your profile & recommendations…</p>
                </div>
              ) : dashboardData.recommendations.length > 0 ? (
                dashboardData.recommendations.slice(0, 3).map((rec) => (
                  <Link
                    key={rec.roleId || rec.title}
                    href="/dashboard/careers"
                    className={styles.careerItem}
                  >
                    <span className={styles.careerEmoji}>🎯</span>
                    <div className={styles.careerInfo}>
                      <h3>{rec.title}</h3>
                      <p>{rec.matchScore}% Match · {rec.demandLevel || "In Demand"}</p>
                    </div>
                    <span className={styles.careerScoreBadge}>{rec.matchScore}%</span>
                  </Link>
                ))
              ) : (
                <div className={styles.emptyState}>
                  <div className={styles.emptyStateIcon}>💡</div>
                  <h3 className={styles.emptyStateTitle}>No Career Recommendations Yet</h3>
                  <p className={styles.emptyStateText}>
                    Add your technical skills and academics to your student profile to generate personalized AI recommendations.
                  </p>
                  <Link href="/dashboard/profile" className="btn btn-primary btn-sm">
                    Complete Student Profile
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Critical Skill Gaps Card */}
          <div className={styles.contentCard}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>Critical Skill Gaps</h2>
              <Link href="/dashboard/roadmap" className={styles.cardActionLink}>
                Generate Roadmap →
              </Link>
            </div>
            <div className={styles.skillList}>
              {loading ? (
                <div className={styles.emptyState}>
                  <p className={styles.emptyStateText}>Loading skill gaps…</p>
                </div>
              ) : dashboardData.skillGaps.length > 0 ? (
                dashboardData.skillGaps.slice(0, 5).map((gap, i) => {
                  const priority = (gap.priority || "medium").toLowerCase();
                  const badgeClass =
                    priority === "critical" || priority === "high"
                      ? "badge-danger"
                      : priority === "medium"
                      ? "badge-warning"
                      : "badge-success";

                  return (
                    <div key={gap.id || i} className={styles.skillItem}>
                      <div>
                        <span className={styles.skillName}>{gap.skill_name}</span>
                        {gap.role_title && (
                          <span style={{ display: "block", fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                            For {gap.role_title}
                          </span>
                        )}
                      </div>
                      <span className={`badge ${badgeClass}`}>
                        {priority}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className={styles.emptyState}>
                  <div className={styles.emptyStateIcon}>🎯</div>
                  <h3 className={styles.emptyStateTitle}>All Skill Gaps Clear</h3>
                  <p className={styles.emptyStateText}>
                    Select a target career path to analyze competency benchmarks and uncover learning priorities.
                  </p>
                  <Link href="/dashboard/careers" className="btn btn-secondary btn-sm">
                    Explore Career Roles
                  </Link>
                </div>
              )}
            </div>
          </div>
        </section>

        {(dashboardData.mentorFeedback || []).length > 0 && (
          <section style={{ marginTop: "24px" }}>
            <div className={styles.contentCard}>
              <div className={styles.cardHeader}>
                <h2 className={styles.cardTitle}>💬 Mentor Guidance & Recommendations</h2>
              </div>
              <div className={styles.skillList}>
                {dashboardData.mentorFeedback.slice(0, 4).map((fb) => (
                  <div key={fb.id} className={styles.skillItem} style={{ alignItems: "flex-start", gap: "12px", flexWrap: "wrap" }}>
                    <div style={{ flex: 1, minWidth: "220px" }}>
                      <span className={styles.skillName}>From {fb.mentor_name || "Your Mentor"}</span>
                      <p style={{ margin: "4px 0 0 0", fontSize: "0.875rem", color: "var(--text-secondary)", lineHeight: 1.5 }}>
                        {fb.message}
                      </p>
                      {fb.recommended_role && (
                        <p style={{ margin: "4px 0 0 0", fontSize: "0.75rem", color: "var(--primary-600)", fontWeight: 600 }}>
                          🎯 Suggested Role: {fb.recommended_role}
                        </p>
                      )}
                      {fb.recommended_resource && (
                        <p style={{ margin: "2px 0 0 0", fontSize: "0.75rem", color: "var(--success-700)" }}>
                          🔗 Resource: {fb.recommended_resource}
                        </p>
                      )}
                    </div>
                    <span className="badge badge-primary">{fb.category}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
          </>
        )}
      </main>
    </div>
  );
}
