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
    resumeHistory: [],
    readinessScore: null,
    roadmapProgress: 0,
    activeRoadmapsCount: 0,
    mentorFeedback: [],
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
          api.getReadiness(),
          api.getUserRoadmaps(),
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

        const resumeHist = results[4].status === "fulfilled" ? results[4].value.data || [] : [];
        const readinessVal =
          results[6].status === "fulfilled"
            ? results[6].value.data?.overallScore ??
              results[6].value.data?.readinessScore ??
              null
            : null;
        const roadmaps = results[7].status === "fulfilled" ? results[7].value.data || [] : [];
        const avgRoadmapPct =
          roadmaps.length > 0
            ? Math.round(
                roadmaps.reduce((acc, rm) => acc + Number(rm.progress_percentage || 0), 0) /
                  roadmaps.length
              )
            : 0;
        const oppsData = results[3].status === "fulfilled" ? results[3].value.data || [] : [];

        setDashboardData({
          roleCount: results[0].status === "fulfilled" ? (results[0].value.data || []).length : 0,
          recommendations: normalizedRecs,
          skillGaps: uniqueGaps,
          opportunitiesCount: results[3].status === "fulfilled" ? results[3].value.count || oppsData.length || 0 : 0,
          opportunitiesList: oppsData,
          resumeScore: resumeHist[0]?.ats_score ?? null,
          resumeHistory: resumeHist,
          readinessScore: readinessVal,
          roadmapProgress: avgRoadmapPct,
          activeRoadmapsCount: roadmaps.length,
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
    : "MD";

  const topMatch = dashboardData.recommendations[0]?.matchScore ?? 0;
  const computedReadiness =
    dashboardData.readinessScore !== null
      ? Math.round(Number(dashboardData.readinessScore))
      : Math.round(
          ((topMatch || 45) * 0.4 +
            (dashboardData.resumeScore ?? 50) * 0.35 +
            (dashboardData.roadmapProgress || 25) * 0.25)
        );
  const gaugeRadius = 44;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeOffset =
    gaugeCircumference - (Math.min(100, Math.max(0, computedReadiness)) / 100) * gaugeCircumference;

  // Skill gap distribution for Donut chart
  const gapCounts = (dashboardData.skillGaps || []).reduce(
    (acc, g) => {
      const p = (g.priority || "medium").toLowerCase();
      if (p === "critical" || p === "high") acc.high += 1;
      else if (p === "low") acc.low += 1;
      else acc.medium += 1;
      return acc;
    },
    { high: 0, medium: 0, low: 0 }
  );
  const totalGaps = gapCounts.high + gapCounts.medium + gapCounts.low;
  const donutRadius = 38;
  const donutCirc = 2 * Math.PI * donutRadius;
  const highDash = totalGaps > 0 ? (gapCounts.high / totalGaps) * donutCirc : 0;
  const medDash = totalGaps > 0 ? (gapCounts.medium / totalGaps) * donutCirc : 0;
  const lowDash = totalGaps > 0 ? (gapCounts.low / totalGaps) * donutCirc : 0;

  // Resume ATS trend points (chronological)
  const atsTrend = [...(dashboardData.resumeHistory || [])]
    .slice(0, 6)
    .reverse()
    .map((item, idx) => ({
      label: item.target_role ? item.target_role.split(" ")[0] : `Scan ${idx + 1}`,
      score: Math.min(100, Math.max(0, Number(item.ats_score || 0))),
    }));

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
                <div className={styles.statIcon} style={{ background: "linear-gradient(135deg, #d5f2f1, #fbcfe8)" }}>🎯</div>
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
        {/* Career Readiness Hero Card */}
        <section className={styles.readinessHero} aria-label="Career Readiness Summary">
          <div className={styles.gaugeWrap}>
            <svg width="112" height="112" viewBox="0 0 112 112" style={{ transform: "rotate(-90deg)" }}>
              <circle cx="56" cy="56" r={gaugeRadius} fill="none" stroke="#eef0f6" strokeWidth="10" />
              <circle
                cx="56"
                cy="56"
                r={gaugeRadius}
                fill="none"
                stroke="#1C2541"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={gaugeCircumference}
                strokeDashoffset={loading ? gaugeCircumference : gaugeOffset}
                style={{ transition: "stroke-dashoffset 0.7s ease" }}
              />
            </svg>
            <div className={styles.gaugeCenter}>
              <span className={styles.gaugeValue}>{loading ? "…" : `${computedReadiness}%`}</span>
              <span className={styles.gaugeSub}>Ready</span>
            </div>
          </div>

          <div className={styles.readinessMeta}>
            <h2>Career Readiness Snapshot</h2>
            <p>
              Your composite readiness combines your top career role alignment, latest Resume ATS score, and active learning roadmap progress.
            </p>
            <div className={styles.readinessPills}>
              <span className={styles.readinessPill}>
                Top Role Match: <strong>{topMatch ? `${topMatch}%` : "Pending"}</strong>
              </span>
              <span className={styles.readinessPill}>
                ATS Score: <strong>{dashboardData.resumeScore !== null ? `${dashboardData.resumeScore}%` : "Not scanned"}</strong>
              </span>
              <span className={styles.readinessPill}>
                Roadmap Progress: <strong>{dashboardData.roadmapProgress}%</strong> ({dashboardData.activeRoadmapsCount} active)
              </span>
            </div>
          </div>

          <div className={styles.quickActionsCol}>
            <Link href="/dashboard/resume" className="btn btn-primary btn-sm">
              Scan Resume →
            </Link>
            <Link href="/dashboard/careers" className="btn btn-outline btn-sm">
              Explore Careers
            </Link>
          </div>
        </section>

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
            <div className={styles.statIcon} style={{ background: "linear-gradient(135deg, #d5f2f1, #fbcfe8)" }}>💼</div>
            <div className={styles.statInfo}>
              <span className={styles.statValue}>{loading ? "…" : dashboardData.opportunitiesCount}</span>
              <span className={styles.statLabel}>Live Opportunities</span>
            </div>
          </Link>
        </section>

        {/* Analytics & Graphs Row */}
        <section className={styles.chartsGrid} aria-label="Career & Resume Analytics">
          {/* Graph 1: Career Match Comparison Bar Chart */}
          <div className={styles.contentCard}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>Career Role Match (%)</h2>
              <Link href="/dashboard/careers" className={styles.cardActionLink}>
                All Roles →
              </Link>
            </div>
            {loading ? (
              <div className={styles.emptyState}>
                <p className={styles.emptyStateText}>Loading role match chart…</p>
              </div>
            ) : dashboardData.recommendations.length > 0 ? (
              <div className={styles.barChartList}>
                {dashboardData.recommendations.slice(0, 5).map((rec) => (
                  <div key={rec.roleId || rec.title} className={styles.barRow}>
                    <div className={styles.barLabelRow}>
                      <span className={styles.barTitle}>{rec.title}</span>
                      <span className={styles.barPercent}>{rec.matchScore}%</span>
                    </div>
                    <div className={styles.barTrack}>
                      <div className={styles.barFill} style={{ width: `${Math.min(100, rec.matchScore)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className={styles.emptyState}>
                <p className={styles.emptyStateText}>Add skills in your profile to plot role match percentages.</p>
                <Link href="/dashboard/profile" className="btn btn-primary btn-sm">
                  Add Skills
                </Link>
              </div>
            )}
          </div>

          {/* Graph 2: Resume ATS Score Trend + Skill Gap Donut */}
          <div className={styles.contentCard}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>
                {atsTrend.length >= 2 ? "Resume ATS Score Trend" : "Skill Gap Distribution"}
              </h2>
              <Link href={atsTrend.length >= 2 ? "/dashboard/resume" : "/dashboard/roadmap"} className={styles.cardActionLink}>
                {atsTrend.length >= 2 ? "Run New Scan →" : "Open Roadmap →"}
              </Link>
            </div>

            {atsTrend.length >= 2 ? (
              <div>
                <svg viewBox="0 0 360 150" style={{ width: "100%", height: "160px", overflow: "visible" }}>
                  <defs>
                    <linearGradient id="atsAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#1C2541" stopOpacity="0.24" />
                      <stop offset="100%" stopColor="#1C2541" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>
                  {/* Grid lines */}
                  {[25, 50, 75, 100].map((val) => {
                    const y = 120 - (val / 100) * 100;
                    return (
                      <g key={val}>
                        <line x1="28" y1={y} x2="345" y2={y} stroke="#eaecf0" strokeDasharray="3 3" />
                        <text x="0" y={y + 4} fontSize="10" fill="#94a3b8">{val}</text>
                      </g>
                    );
                  })}
                  {(() => {
                    const pts = atsTrend.map((p, i) => {
                      const x = 38 + (i * (300 / Math.max(1, atsTrend.length - 1)));
                      const y = 120 - (p.score / 100) * 100;
                      return { x, y, ...p };
                    });
                    const polyPoints = pts.map((p) => `${p.x},${p.y}`).join(" ");
                    const areaPath = `M ${pts[0].x},120 L ${pts.map((p) => `${p.x},${p.y}`).join(" L ")} L ${pts[pts.length - 1].x},120 Z`;
                    return (
                      <>
                        <path d={areaPath} fill="url(#atsAreaGrad)" />
                        <polyline fill="none" stroke="#1C2541" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" points={polyPoints} />
                        {pts.map((p, idx) => (
                          <g key={idx}>
                            <circle cx={p.x} cy={p.y} r="5" fill="#ffffff" stroke="#1C2541" strokeWidth="2.5" />
                            <text x={p.x} y={p.y - 10} textAnchor="middle" fontSize="10" fontWeight="700" fill="#0B132B">
                              {p.score}%
                            </text>
                            <text x={p.x} y="140" textAnchor="middle" fontSize="10" fill="#64748b">
                              {p.label}
                            </text>
                          </g>
                        ))}
                      </>
                    );
                  })()}
                </svg>
              </div>
            ) : (
              <div className={styles.donutLayout}>
                <div style={{ position: "relative", width: "110px", height: "110px", flexShrink: 0 }}>
                  <svg width="110" height="110" viewBox="0 0 110 110" style={{ transform: "rotate(-90deg)" }}>
                    <circle cx="55" cy="55" r={donutRadius} fill="none" stroke="#eef0f6" strokeWidth="12" />
                    {totalGaps > 0 && (
                      <>
                        <circle
                          cx="55" cy="55" r={donutRadius} fill="none" stroke="#ef4444" strokeWidth="12"
                          strokeDasharray={`${highDash} ${donutCirc}`} strokeDashoffset={0}
                        />
                        <circle
                          cx="55" cy="55" r={donutRadius} fill="none" stroke="#f59e0b" strokeWidth="12"
                          strokeDasharray={`${medDash} ${donutCirc}`} strokeDashoffset={-highDash}
                        />
                        <circle
                          cx="55" cy="55" r={donutRadius} fill="none" stroke="#10b981" strokeWidth="12"
                          strokeDasharray={`${lowDash} ${donutCirc}`} strokeDashoffset={-(highDash + medDash)}
                        />
                      </>
                    )}
                  </svg>
                  <div className={styles.gaugeCenter}>
                    <span className={styles.gaugeValue} style={{ fontSize: "1.25rem" }}>{totalGaps}</span>
                    <span className={styles.gaugeSub}>Gaps</span>
                  </div>
                </div>
                <div className={styles.donutLegend}>
                  <div className={styles.legendItem}>
                    <span className={styles.legendLeft}><span className={styles.legendDot} style={{ background: "#ef4444" }} />High / Critical</span>
                    <strong>{gapCounts.high}</strong>
                  </div>
                  <div className={styles.legendItem}>
                    <span className={styles.legendLeft}><span className={styles.legendDot} style={{ background: "#f59e0b" }} />Medium</span>
                    <strong>{gapCounts.medium}</strong>
                  </div>
                  <div className={styles.legendItem}>
                    <span className={styles.legendLeft}><span className={styles.legendDot} style={{ background: "#10b981" }} />Low</span>
                    <strong>{gapCounts.low}</strong>
                  </div>
                </div>
              </div>
            )}
          </div>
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

        {(dashboardData.opportunitiesList || []).length > 0 && (
          <section style={{ marginTop: "24px" }}>
            <div className={styles.contentCard}>
              <div className={styles.cardHeader}>
                <h2 className={styles.cardTitle}>Live Indian Tech Opportunities</h2>
                <Link href="/dashboard/opportunities" className={styles.cardActionLink}>
                  Browse All {dashboardData.opportunitiesCount} →
                </Link>
              </div>
              <div className={styles.oppStripGrid}>
                {dashboardData.opportunitiesList.slice(0, 3).map((opp) => (
                  <div key={opp.id} className={styles.oppMiniCard}>
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                        <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--primary-600)" }}>{opp.company}</span>
                        <span className="badge badge-primary">{opp.experience_level === "mid_senior" ? "Experienced" : "Entry / Intern"}</span>
                      </div>
                      <h3 style={{ fontSize: "0.9375rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "4px", lineHeight: 1.35 }}>
                        {opp.title}
                      </h3>
                      <p style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                        {opp.location}
                      </p>
                    </div>
                    <Link href="/dashboard/opportunities" className="btn btn-outline btn-sm" style={{ width: "100%" }}>
                      View &amp; Apply →
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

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
