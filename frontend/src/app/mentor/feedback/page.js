"use client";
import { useEffect, useState } from "react";
import styles from "../../dashboard/dashboard.module.css";
import MentorSidebar from "@/components/MentorSidebar/MentorSidebar";
import { api } from "@/lib/api";

export default function MentorFeedbackPage() {
  const [students, setStudents] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({
    studentId: "",
    category: "general",
    recommendedRole: "",
    recommendedResource: "",
    message: "",
  });

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [studRes, fbRes] = await Promise.all([
          api.mentorGetStudents(),
          api.mentorGetFeedback(),
        ]);
        if (!active) return;
        const studList = studRes.success ? studRes.data || [] : [];
        setStudents(studList);
        if (studList.length > 0) {
          setForm((prev) => ({ ...prev, studentId: String(studList[0].id) }));
        }
        if (fbRes.success) setHistory(fbRes.data || []);
      } catch (err) {
        if (active) setError(err.message || "Could not load feedback center.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.studentId || !form.message.trim()) return;
    setSending(true);
    setError("");
    setNotice("");
    try {
      const res = await api.mentorSendFeedback({
        ...form,
        studentId: Number(form.studentId),
      });
      if (res.success && res.data) {
        const student = students.find((s) => s.id === Number(form.studentId));
        setHistory((prev) => [
          {
            ...res.data,
            student_name: student ? `${student.first_name} ${student.last_name}` : "Student",
          },
          ...prev,
        ]);
        setForm((prev) => ({ ...prev, recommendedRole: "", recommendedResource: "", message: "" }));
        setNotice("Feedback & recommendation sent!");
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
            <h1 className={styles.pageTitle}>Feedback & Mentorship History 💬</h1>
            <p className={styles.pageSubtitle}>
              Recommend career paths, resources, and actionable improvements to your assigned students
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

        <div className={styles.twoColLayout}>
          <div className="card" style={{ padding: "24px" }}>
            <h3 style={{ margin: "0 0 16px 0", fontSize: "1.125rem", fontWeight: 700 }}>Send New Guidance</h3>
            {students.length === 0 && !loading ? (
              <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>
                You need at least one assigned student before sending feedback.
              </p>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Select Student</label>
                  <select value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} className="input-field" required>
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.first_name} {s.last_name} ({s.email})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Category</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-field">
                    <option value="general">General Mentorship</option>
                    <option value="profile">Profile & Skills</option>
                    <option value="resume">Resume & ATS</option>
                    <option value="roadmap">Learning Roadmap</option>
                    <option value="career">Career Recommendation</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Recommended Career Role (optional)</label>
                  <input type="text" placeholder="e.g. Full Stack Developer" value={form.recommendedRole} onChange={(e) => setForm({ ...form, recommendedRole: e.target.value })} className="input-field" />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Recommended Resource / Opportunity (optional)</label>
                  <input type="text" placeholder="https://..." value={form.recommendedResource} onChange={(e) => setForm({ ...form, recommendedResource: e.target.value })} className="input-field" />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "4px", fontWeight: 600 }}>Feedback Message *</label>
                  <textarea rows={4} required placeholder="Write clear, actionable advice…" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="input-field" />
                </div>
                <button type="submit" disabled={sending} className="btn btn-primary">
                  {sending ? "Sending…" : "Send Feedback"}
                </button>
              </form>
            )}
          </div>

          <div className="card" style={{ padding: "24px" }}>
            <h3 style={{ margin: "0 0 16px 0", fontSize: "1.125rem", fontWeight: 700 }}>Mentorship History ({history.length})</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {loading ? (
                <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>Loading mentorship history…</p>
              ) : history.length === 0 ? (
                <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>No feedback sent yet.</p>
              ) : (
                history.map((item) => (
                  <div key={item.id} style={{ padding: "14px", borderRadius: "var(--radius-md)", background: "var(--surface-secondary)", border: "1px solid var(--border-light)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                      <strong>{item.student_name}</strong>
                      <span className="badge badge-primary">{item.category}</span>
                    </div>
                    <p style={{ margin: 0, fontSize: "0.875rem", color: "var(--text-primary)" }}>{item.message}</p>
                    {item.recommended_role && <p style={{ margin: "6px 0 0 0", fontSize: "0.75rem", color: "var(--primary-600)", fontWeight: 600 }}>🎯 Suggested Role: {item.recommended_role}</p>}
                    {item.recommended_resource && <p style={{ margin: "2px 0 0 0", fontSize: "0.75rem", color: "var(--success-700)" }}>🔗 Resource: {item.recommended_resource}</p>}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
