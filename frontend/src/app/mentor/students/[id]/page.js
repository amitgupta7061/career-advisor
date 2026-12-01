"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import styles from "../../../dashboard/dashboard.module.css";
import MentorSidebar from "@/components/MentorSidebar/MentorSidebar";
import { api } from "@/lib/api";

export default function MentorStudentDetailPage() {
  const params = useParams();
  const studentId = params?.id;
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [sending, setSending] = useState(false);
  const [feedbackForm, setFeedbackForm] = useState({
    category: "profile",
    recommendedRole: "",
    recommendedResource: "",
    message: "",
  });

  useEffect(() => {
    let active = true;
    async function load() {
      if (!studentId) return;
      setLoading(true);
      try {
        const res = await api.mentorGetStudentDetail(studentId);
        if (active && res.success) setDetail(res.data);
      } catch (err) {
        if (active) setError(err.message || "Could not load student details.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [studentId]);

  async function handleSendFeedback(e) {
    e.preventDefault();
    if (!feedbackForm.message.trim()) return;
    setSending(true);
    setError("");
    setNotice("");
    try {
      const res = await api.mentorSendFeedback({
        studentId: Number(studentId),
        ...feedbackForm,
      });
      if (res.success && res.data) {
        setDetail((prev) => ({
          ...prev,
          feedbackHistory: [res.data, ...(prev?.feedbackHistory || [])],
        }));
        setFeedbackForm({ category: "profile", recommendedRole: "", recommendedResource: "", message: "" });
        setNotice("Feedback & recommendation sent to student!");
      }
    } catch (err) {
      setError(err.message || "Failed to send feedback.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className={styles.dashboard}>
      <MentorSidebar />

      <main className={styles.mainContent}>
        <header className={styles.topBar}>
          <div className={styles.pageHeader}>
            <Link href="/mentor/students" style={{ fontSize: "0.8125rem", color: "var(--primary-600)", fontWeight: 600, marginBottom: "6px" }}>
              ← Back to Assigned Students
            </Link>
            <h1 className={styles.pageTitle}>
              {detail?.student ? `${detail.student.first_name} ${detail.student.last_name}` : "Student Review"} 🎓
            </h1>
            <p className={styles.pageSubtitle}>
              {detail?.student?.email || ""} · Profile Completeness: {detail?.profile?.profile_completeness || 0}%
            </p>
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

        {loading ? (
          <div className="card" style={{ padding: "32px", textAlign: "center" }}>
            <p style={{ color: "var(--text-secondary)" }}>Loading student profile, roadmaps, and resume insights…</p>
          </div>
        ) : detail && (
          <div className={styles.twoColLayout}>
            {/* Left Column: Student Profile, Skills, Projects, Skill Gaps, Roadmaps */}
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              <div className="card" style={{ padding: "22px" }}>
                <h3 style={{ margin: "0 0 12px 0", fontSize: "1.0625rem", fontWeight: 700 }}>Skills ({detail.skills.length})</h3>
                {detail.skills.length === 0 ? (
                  <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>No skills added yet.</p>
                ) : (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    {detail.skills.map((s) => (
                      <span key={s.id} className="badge badge-primary">
                        {s.skill_name} ({s.proficiency_level})
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="card" style={{ padding: "22px" }}>
                <h3 style={{ margin: "0 0 12px 0", fontSize: "1.0625rem", fontWeight: 700 }}>Academics & Projects</h3>
                {detail.academics.map((a) => (
                  <div key={a.id} style={{ padding: "10px 12px", borderRadius: "var(--radius-md)", background: "var(--surface-secondary)", marginBottom: "8px" }}>
                    <strong style={{ fontSize: "0.9375rem" }}>{a.degree} in {a.field_of_study || "General"}</strong>
                    <p style={{ margin: "2px 0 0 0", fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                      {a.institution_name} · Grade: {a.grade_score}
                    </p>
                  </div>
                ))}
                {detail.projects.map((p) => (
                  <div key={p.id} style={{ padding: "10px 12px", borderRadius: "var(--radius-md)", background: "var(--surface-secondary)", marginBottom: "8px" }}>
                    <strong style={{ fontSize: "0.9375rem" }}>🛠️ {p.title}</strong>
                    <p style={{ margin: "2px 0 0 0", fontSize: "0.8125rem", color: "var(--text-secondary)" }}>{p.description}</p>
                  </div>
                ))}
              </div>

              <div className="card" style={{ padding: "22px" }}>
                <h3 style={{ margin: "0 0 12px 0", fontSize: "1.0625rem", fontWeight: 700 }}>Learning Roadmaps & Resume ATS</h3>
                {detail.roadmaps.map((r) => (
                  <div key={r.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", borderRadius: "var(--radius-md)", background: "var(--surface-secondary)", marginBottom: "8px" }}>
                    <div>
                      <strong style={{ fontSize: "0.875rem" }}>{r.title || r.target_role}</strong>
                      <span style={{ display: "block", fontSize: "0.75rem", color: "var(--text-secondary)" }}>Status: {r.status}</span>
                    </div>
                    <span className="badge badge-success">{r.progress_percentage || 0}%</span>
                  </div>
                ))}
                {detail.resumeHistory.map((ra) => (
                  <div key={ra.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", borderRadius: "var(--radius-md)", background: "var(--surface-secondary)", marginBottom: "8px" }}>
                    <span style={{ fontSize: "0.875rem" }}>Resume Scan: {ra.target_role}</span>
                    <span className="badge badge-primary">{ra.ats_score}% ATS</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column: Send Feedback & Mentorship History */}
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              <div className="card" style={{ padding: "22px" }}>
                <h3 style={{ margin: "0 0 14px 0", fontSize: "1.0625rem", fontWeight: 700 }}>💬 Provide Guidance & Recommendations</h3>
                <form onSubmit={handleSendFeedback} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Feedback Area</label>
                    <select value={feedbackForm.category} onChange={(e) => setFeedbackForm({ ...feedbackForm, category: e.target.value })} className="input-field">
                      <option value="profile">Profile & Skills</option>
                      <option value="resume">Resume & ATS</option>
                      <option value="roadmap">Learning Roadmap</option>
                      <option value="career">Career Path Recommendation</option>
                      <option value="general">General Mentorship</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Recommended Career Role (optional)</label>
                    <input type="text" placeholder="e.g. Backend Developer" value={feedbackForm.recommendedRole} onChange={(e) => setFeedbackForm({ ...feedbackForm, recommendedRole: e.target.value })} className="input-field" />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Recommended Course / Resource URL (optional)</label>
                    <input type="text" placeholder="e.g. https://roadmap.sh/backend" value={feedbackForm.recommendedResource} onChange={(e) => setFeedbackForm({ ...feedbackForm, recommendedResource: e.target.value })} className="input-field" />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Guidance / Feedback Message *</label>
                    <textarea rows={4} required placeholder="Write actionable feedback for this student…" value={feedbackForm.message} onChange={(e) => setFeedbackForm({ ...feedbackForm, message: e.target.value })} className="input-field" />
                  </div>
                  <button type="submit" disabled={sending} className="btn btn-primary">
                    {sending ? "Sending…" : "Send Feedback & Recommendation"}
                  </button>
                </form>
              </div>

              <div className="card" style={{ padding: "22px" }}>
                <h3 style={{ margin: "0 0 12px 0", fontSize: "1.0625rem", fontWeight: 700 }}>Mentorship History ({detail.feedbackHistory.length})</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {detail.feedbackHistory.length === 0 ? (
                    <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>No feedback sent to this student yet.</p>
                  ) : (
                    detail.feedbackHistory.map((fb) => (
                      <div key={fb.id} style={{ padding: "12px", borderRadius: "var(--radius-md)", background: "var(--surface-secondary)", border: "1px solid var(--border-light)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                          <span className="badge badge-primary">{fb.category}</span>
                          <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>{new Date(fb.created_at).toLocaleDateString()}</span>
                        </div>
                        <p style={{ margin: "6px 0 0 0", fontSize: "0.875rem", color: "var(--text-primary)" }}>{fb.message}</p>
                        {fb.recommended_role && <p style={{ margin: "4px 0 0 0", fontSize: "0.75rem", color: "var(--primary-600)", fontWeight: 600 }}>🎯 Suggested Role: {fb.recommended_role}</p>}
                        {fb.recommended_resource && <p style={{ margin: "2px 0 0 0", fontSize: "0.75rem", color: "var(--success-700)" }}>🔗 Resource: {fb.recommended_resource}</p>}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
