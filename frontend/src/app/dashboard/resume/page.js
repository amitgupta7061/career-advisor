"use client";
import { useEffect, useState } from "react";
import styles from "../dashboard.module.css";
import DashboardSidebar from "@/components/DashboardSidebar/DashboardSidebar";
import { api } from "@/lib/api";

export default function ResumePage() {
  const [targetRole, setTargetRole] = useState("Full Stack Developer");
  const [targetRolesList, setTargetRolesList] = useState([]);
  const [analysisMode, setAnalysisMode] = useState("ai"); // "ai" | "heuristic"
  const [inputMode, setInputMode] = useState("file"); // "file" | "text"
  const [resumeFile, setResumeFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [resumeText, setResumeText] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [results, setResults] = useState(null);
  const [aiProvider, setAiProvider] = useState(null);
  const [fallbackNotice, setFallbackNotice] = useState(null);
  const [error, setError] = useState("");
  const [inputBullet, setInputBullet] = useState("Responsible for building React frontend components.");
  const [enhancedBullet, setEnhancedBullet] = useState("");
  const [enhancing, setEnhancing] = useState(false);
  const [keywordFilter, setKeywordFilter] = useState("all"); // "all" | "matched" | "missing"
  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);

  // Load target roles and past analysis history on mount
  useEffect(() => {
    let isCurrent = true;
    async function loadInitial() {
      try {
        const rolesRes = await api.getTargetRoles();
        if (isCurrent && rolesRes.success && rolesRes.data) {
          setTargetRolesList(rolesRes.data);
          if (rolesRes.data.length > 0) {
            setTargetRole(rolesRes.data[0].name || rolesRes.data[0]);
          }
        }
      } catch {}

      try {
        const histRes = await api.getResumeHistory();
        if (isCurrent && histRes.success && histRes.data) {
          setHistory(histRes.data);
        }
      } catch {}
    }
    loadInitial();
    return () => { isCurrent = false; };
  }, []);

  const handleFileSelect = (file) => {
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "docx", "txt", "md"].includes(ext)) {
      setError("Unsupported file format. Please upload a PDF, DOCX, TXT, or MD resume.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Resume file is too large. Maximum allowed size is 5 MB.");
      return;
    }
    setError("");
    setResumeFile(file);
  };

  const handleAnalyze = async () => {
    if (inputMode === "file") {
      if (!resumeFile) {
        setError("Please select or drop a resume file (PDF, DOCX, TXT, or MD).");
        return;
      }
      setAnalyzing(true);
      setError("");
      try {
        const response = await api.analyzeResumeFile(resumeFile, targetRole, analysisMode);
        if (response.success && response.data) {
          setResults(response.data);
          setAiProvider(response.providerUsed || "AI Resume Engine");
          setFallbackNotice(response.fallbackNotice || null);
          if (response.extractedText) {
            setResumeText(response.extractedText);
          }

          const histRes = await api.getResumeHistory();
          if (histRes.success && histRes.data) {
            setHistory(histRes.data);
          }
        }
      } catch (err) {
        setError(err.message || "Failed to parse and analyze resume file.");
      } finally {
        setAnalyzing(false);
      }
      return;
    }

    const trimmed = resumeText.trim();
    const words = trimmed.split(/\s+/).filter((w) => /[a-zA-Z0-9]/.test(w));
    if (!trimmed || trimmed.length < 50 || words.length < 15) {
      setError("Please paste a complete resume (at least 50 characters and 15 words including skills, education, or experience).");
      return;
    }
    setAnalyzing(true);
    setError("");
    try {
      const response = await api.analyzeResume({ resumeText, targetRole, analysisMode });
      if (response.success && response.data) {
        setResults(response.data);
        setAiProvider(response.providerUsed || "AI Resume Engine");
        setFallbackNotice(response.fallbackNotice || null);

        // Refresh analysis history
        const histRes = await api.getResumeHistory();
        if (histRes.success && histRes.data) {
          setHistory(histRes.data);
        }
      }
    } catch (err) {
      setError(err.message || "Failed to analyze resume. Please verify text formatting.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleEnhanceBullet = async () => {
    if (!inputBullet || inputBullet.trim().length < 10) return;
    setEnhancing(true);
    setError("");
    try {
      const res = await api.enhanceBullet(inputBullet);
      if (res.success && res.data) {
        setEnhancedBullet(res.data.enhanced || res.data.enhancedBullet || res.data);
      }
    } catch (err) {
      setError(err.message || "Could not enhance bullet point.");
    } finally {
      setEnhancing(false);
    }
  };

  const hasResults = Boolean(results);
  const atsScore = results?.atsScore ?? 0;
  const breakdown = results?.breakdown ?? {
    keywordsScore: 0,
    verbsScore: 0,
    impactScore: 0,
    formattingScore: 0,
  };
  const matchedKeywords = results?.matchedKeywords ?? [];
  const missingKeywords = results?.missingKeywords ?? [];
  const feedbackSummary = results?.feedback?.summary || "";
  const strengths = results?.feedback?.strengths || [];
  const suggestions = results?.feedback?.improvements || results?.suggestions || [];

  const displayedKeywords =
    keywordFilter === "matched"
      ? matchedKeywords
      : keywordFilter === "missing"
      ? missingKeywords
      : [...matchedKeywords, ...missingKeywords];

  return (
    <div className={styles.dashboard}>
      <DashboardSidebar />

      <main className={styles.mainContent}>
        <header className={styles.topBar}>
          <div className={styles.pageHeader}>
            <h1 className={styles.pageTitle}>AI Resume ATS Scanner 📄</h1>
            <p className={styles.pageSubtitle}>
              Applicant Tracking System keyword matching, impact scoring, and Google XYZ bullet optimization
            </p>
          </div>
          <div className={styles.topBarActions}>
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="btn btn-outline btn-sm"
            >
              {showHistory ? "Hide Scan History" : `Past Scans (${history.length})`}
            </button>
          </div>
        </header>

        {error && (
          <div style={{ padding: "14px 18px", borderRadius: "var(--radius-md)", background: "var(--danger-50)", border: "1px solid var(--danger-200)", color: "var(--danger-600)", marginBottom: "20px", fontSize: "0.875rem" }}>
            ⚠️ {error}
          </div>
        )}

        {/* Scan History View */}
        {showHistory && (
          <div className="card" style={{ padding: "20px", marginBottom: "24px" }}>
            <h3 style={{ margin: "0 0 14px 0", fontSize: "1rem", color: "var(--text-primary)", fontWeight: 700 }}>
              📊 Past ATS Scans
            </h3>
            {history.length === 0 ? (
              <p style={{ margin: 0, fontSize: "0.875rem", color: "var(--text-secondary)" }}>No scan history recorded yet.</p>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))", gap: "12px" }}>
                {history.map((item) => (
                  <div key={item.id} style={{ padding: "14px", borderRadius: "var(--radius-md)", background: "var(--surface-secondary)", border: "1px solid var(--border-light)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                      <span style={{ fontWeight: 700, fontSize: "0.9375rem", color: "var(--text-primary)" }}>
                        {item.target_role}
                      </span>
                      <span className={`badge ${item.ats_score >= 80 ? "badge-success" : item.ats_score >= 60 ? "badge-primary" : "badge-danger"}`}>
                        {item.ats_score}% ATS
                      </span>
                    </div>
                    <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                      {new Date(item.created_at).toLocaleDateString()} {new Date(item.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* AI Provider Badge */}
        {aiProvider && (
          <div
            className={styles.calloutBanner}
            style={{
              background: fallbackNotice ? "var(--warning-50)" : "var(--primary-50)",
              border: fallbackNotice ? "1px solid var(--warning-200)" : "1px solid var(--primary-200)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <span style={{ fontSize: "1.5rem" }}>🤖</span>
              <div>
                <span style={{ fontWeight: 700, fontSize: "0.875rem", color: "var(--primary-900)" }}>
                  ATS Engine Provider: {aiProvider}
                </span>
                {fallbackNotice && (
                  <p style={{ margin: "2px 0 0 0", fontSize: "0.75rem", color: "var(--warning-600)", fontWeight: 500 }}>
                    ⚠️ {fallbackNotice}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Responsive Two Column Layout */}
        <div className={styles.twoColLayout}>
          {/* Left Column: Input and Bullet Enhancer */}
          <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            {/* Input Card */}
            <div className="card" style={{ padding: "24px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "10px" }}>
                <label style={{ fontSize: "0.9375rem", fontWeight: 700, color: "var(--text-primary)" }}>
                  Target Career Role
                </label>
                <select
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="input-field"
                  style={{ width: "auto", minWidth: "200px" }}
                >
                  {targetRolesList.length > 0 ? (
                    targetRolesList.map((r) => (
                      <option key={r.id || r.name} value={r.name}>
                        {r.name}
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="Full Stack Developer">Full Stack Developer</option>
                      <option value="AI / ML Engineer">AI / Machine Learning Engineer</option>
                      <option value="Software Engineer">Software Engineer</option>
                      <option value="Cloud & DevOps Engineer">Cloud & DevOps Engineer</option>
                      <option value="Data Scientist">Data Scientist</option>
                    </>
                  )}
                </select>
              </div>

              {/* Analysis Engine Selector: AI vs Heuristic */}
              <div style={{ marginBottom: "16px" }}>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "8px" }}>
                  Analysis Engine
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <button
                    type="button"
                    onClick={() => setAnalysisMode("ai")}
                    style={{
                      padding: "10px 12px",
                      borderRadius: "10px",
                      border: analysisMode === "ai" ? "1.5px solid var(--primary-600)" : "1px solid var(--border-light)",
                      background: analysisMode === "ai" ? "var(--primary-50)" : "#ffffff",
                      textAlign: "left",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ fontSize: "0.875rem", fontWeight: 700, color: analysisMode === "ai" ? "var(--primary-700)" : "var(--text-primary)" }}>
                      AI Engine
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)", marginTop: "2px" }}>
                      Gemini / OpenRouter deep review
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAnalysisMode("heuristic")}
                    style={{
                      padding: "10px 12px",
                      borderRadius: "10px",
                      border: analysisMode === "heuristic" ? "1.5px solid var(--primary-600)" : "1px solid var(--border-light)",
                      background: analysisMode === "heuristic" ? "var(--primary-50)" : "#ffffff",
                      textAlign: "left",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ fontSize: "0.875rem", fontWeight: 700, color: analysisMode === "heuristic" ? "var(--primary-700)" : "var(--text-primary)" }}>
                      Heuristic Algorithm
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)", marginTop: "2px" }}>
                      Instant deterministic ATS score
                    </div>
                  </button>
                </div>
              </div>

              {/* Mode Switcher: Upload File vs Paste Text */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "6px",
                  padding: "4px",
                  background: "var(--surface-secondary)",
                  border: "1px solid var(--border-light)",
                  borderRadius: "10px",
                  marginBottom: "16px",
                }}
              >
                <button
                  type="button"
                  onClick={() => { setInputMode("file"); setError(""); }}
                  style={{
                    padding: "8px 12px",
                    borderRadius: "7px",
                    border: "none",
                    fontSize: "0.875rem",
                    fontWeight: 600,
                    cursor: "pointer",
                    background: inputMode === "file" ? "#ffffff" : "transparent",
                    color: inputMode === "file" ? "var(--primary-600)" : "var(--text-secondary)",
                    boxShadow: inputMode === "file" ? "0 1px 3px rgba(15, 23, 42, 0.08)" : "none",
                  }}
                >
                  Upload Resume File
                </button>
                <button
                  type="button"
                  onClick={() => { setInputMode("text"); setError(""); }}
                  style={{
                    padding: "8px 12px",
                    borderRadius: "7px",
                    border: "none",
                    fontSize: "0.875rem",
                    fontWeight: 600,
                    cursor: "pointer",
                    background: inputMode === "text" ? "#ffffff" : "transparent",
                    color: inputMode === "text" ? "var(--primary-600)" : "var(--text-secondary)",
                    boxShadow: inputMode === "text" ? "0 1px 3px rgba(15, 23, 42, 0.08)" : "none",
                  }}
                >
                  Paste Resume Text
                </button>
              </div>

              {inputMode === "file" ? (
                <div>
                  <label
                    htmlFor="resumeFileInput"
                    onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragActive(false);
                      handleFileSelect(e.dataTransfer.files?.[0]);
                    }}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      textAlign: "center",
                      padding: "36px 20px",
                      borderRadius: "12px",
                      border: `2px dashed ${dragActive ? "var(--primary-600)" : "var(--border-default)"}`,
                      background: dragActive ? "var(--primary-50)" : "var(--surface-secondary)",
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <input
                      id="resumeFileInput"
                      type="file"
                      accept=".pdf,.docx,.txt,.md"
                      style={{ display: "none" }}
                      onChange={(e) => handleFileSelect(e.target.files?.[0])}
                    />
                    <div
                      style={{
                        width: "46px",
                        height: "46px",
                        borderRadius: "12px",
                        background: "#ffffff",
                        border: "1px solid var(--border-light)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        marginBottom: "12px",
                        color: "var(--primary-600)",
                      }}
                    >
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="17 8 12 3 7 8" />
                        <line x1="12" y1="3" x2="12" y2="15" />
                      </svg>
                    </div>
                    <span style={{ fontWeight: 700, fontSize: "0.9375rem", color: "var(--text-primary)" }}>
                      {resumeFile ? resumeFile.name : "Click to upload or drag & drop your resume"}
                    </span>
                    <span style={{ fontSize: "0.8125rem", color: "var(--text-secondary)", marginTop: "4px" }}>
                      {resumeFile
                        ? `${(resumeFile.size / 1024).toFixed(1)} KB • Ready to scan`
                        : "Supports PDF, DOCX, TXT, MD (Max 5 MB)"}
                    </span>
                  </label>

                  {resumeFile && (
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "10px" }}>
                      <span style={{ fontSize: "0.75rem", color: "var(--success-700)", fontWeight: 600 }}>
                        File attached: {resumeFile.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => setResumeFile(null)}
                        style={{
                          background: "none",
                          border: "none",
                          color: "var(--danger-600)",
                          fontSize: "0.75rem",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        Remove file
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div style={{ marginBottom: "8px" }}>
                    <label style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--text-secondary)" }}>
                      Paste Resume Content (Text / Markdown)
                    </label>
                  </div>

                  <textarea
                    rows={12}
                    value={resumeText}
                    onChange={(e) => setResumeText(e.target.value)}
                    placeholder="Paste your complete resume here (Education, Experience, Skills, Projects, Certifications)..."
                    className="input-field"
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.8125rem",
                      lineHeight: "1.5",
                      resize: "vertical",
                    }}
                  />
                </>
              )}

              <button
                onClick={handleAnalyze}
                disabled={analyzing}
                className="btn btn-primary btn-lg"
                style={{ width: "100%", marginTop: "16px" }}
              >
                {analyzing ? "⚡ Running ATS Engine…" : "Analyze ATS Score & Keywords →"}
              </button>
            </div>

            {/* Google XYZ Formula Bullet Enhancer */}
            <div className="card" style={{ padding: "24px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
                <span style={{ fontSize: "1.5rem" }}>⚡</span>
                <div>
                  <h3 style={{ margin: 0, fontSize: "1.0625rem", color: "var(--text-primary)", fontWeight: 700 }}>
                    Google XYZ Bullet Point Enhancer
                  </h3>
                  <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                    Formula: &ldquo;Accomplished [X] as measured by [Y], by doing [Z]&rdquo;
                  </span>
                </div>
              </div>

              <input
                type="text"
                value={inputBullet}
                onChange={(e) => setInputBullet(e.target.value)}
                placeholder="Paste a weak bullet point from your resume..."
                className="input-field"
                style={{ marginBottom: "12px" }}
              />

              <button
                onClick={handleEnhanceBullet}
                disabled={enhancing}
                className="btn btn-secondary btn-sm"
              >
                {enhancing ? "Optimizing…" : "Transform with XYZ Formula"}
              </button>

              {enhancedBullet && (
                <div style={{ marginTop: "16px", padding: "16px", borderRadius: "var(--radius-md)", background: "var(--success-50)", border: "1px solid var(--success-200)" }}>
                  <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--success-700)", textTransform: "uppercase" }}>
                    ⭐ ATS High-Impact Version:
                  </span>
                  <p style={{ margin: "6px 0 0 0", fontSize: "0.875rem", color: "var(--success-700)", fontWeight: 600, lineHeight: "1.5" }}>
                    {enhancedBullet}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Graphical ATS Score & Deep-Dive Breakdown */}
          <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            {/* ATS Score Card */}
            <div className="card" style={{ padding: "28px", textAlign: "center" }}>
              <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Overall ATS Compatibility Score
              </span>

              {/* Radial Score Meter */}
              <div
                style={{
                  margin: "18px auto",
                  width: "130px",
                  height: "130px",
                  borderRadius: "50%",
                  background: !hasResults
                    ? "var(--surface-secondary)"
                    : atsScore >= 80
                    ? "linear-gradient(135deg, #dcfce7, #bbf7d0)"
                    : atsScore >= 60
                    ? "linear-gradient(135deg, #e0e7ff, #c7d2fe)"
                    : "linear-gradient(135deg, #fee2e2, #fecaca)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  border: `5px solid ${!hasResults ? "var(--border-default)" : atsScore >= 80 ? "var(--success-500)" : atsScore >= 60 ? "var(--primary-600)" : "var(--danger-500)"}`,
                }}
              >
                <span
                  style={{
                    fontSize: "2.5rem",
                    fontWeight: 800,
                    color: !hasResults ? "var(--text-secondary)" : atsScore >= 80 ? "var(--success-700)" : atsScore >= 60 ? "var(--primary-800)" : "var(--danger-600)",
                    lineHeight: 1,
                  }}
                >
                  {hasResults ? atsScore : "—"}
                </span>
                <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--text-secondary)", marginTop: "2px" }}>
                  {hasResults ? "/ 100" : "Not Scanned"}
                </span>
              </div>

              <span
                className={`badge ${!hasResults ? "badge-neutral" : atsScore >= 80 ? "badge-success" : atsScore >= 60 ? "badge-primary" : "badge-danger"}`}
                style={{ fontSize: "0.8125rem", padding: "6px 14px" }}
              >
                {!hasResults
                  ? "Paste your resume and click Analyze"
                  : atsScore >= 80
                  ? "Top 10% ATS Candidate 🚀"
                  : atsScore >= 60
                  ? "Competitive — Needs Minor Polish ⚡"
                  : "Needs Optimization Before Applying 🌱"}
              </span>

              {feedbackSummary && (
                <p style={{ margin: "14px 0 0 0", fontSize: "0.8125rem", color: "var(--text-secondary)", lineHeight: "1.5" }}>
                  {feedbackSummary}
                </p>
              )}

              {/* 4 Pillar Sub-scores */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginTop: "24px", textAlign: "left" }}>
                {[
                  { label: "Role Keywords", val: breakdown.keywordsScore, color: "var(--success-500)" },
                  { label: "Action Verbs", val: breakdown.verbsScore, color: "var(--primary-500)" },
                  { label: "Measurable Impact", val: breakdown.impactScore, color: "var(--warning-500)" },
                  { label: "Formatting Cleanliness", val: breakdown.formattingScore, color: "var(--info-500)" },
                ].map((item) => (
                  <div key={item.label} style={{ padding: "12px 14px", borderRadius: "var(--radius-md)", background: "var(--surface-secondary)", border: "1px solid var(--border-light)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                      <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)", fontWeight: 600 }}>{item.label}</span>
                      <span style={{ fontSize: "0.875rem", fontWeight: 700, color: "var(--text-primary)" }}>{item.val}%</span>
                    </div>
                    <div style={{ width: "100%", height: "6px", background: "var(--neutral-200)", borderRadius: "3px", overflow: "hidden" }}>
                      <div style={{ width: `${item.val}%`, height: "100%", background: item.color, borderRadius: "3px" }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Keyword Audit Card */}
            <div className="card" style={{ padding: "24px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px", flexWrap: "wrap", gap: "8px" }}>
                <h4 style={{ margin: 0, fontSize: "0.9375rem", color: "var(--text-primary)", fontWeight: 700 }}>
                  🏷️ ATS Keyword Match Analysis
                </h4>
                <div style={{ display: "flex", gap: "4px" }}>
                  {["all", "matched", "missing"].map((tab) => {
                    const isTab = keywordFilter === tab;
                    return (
                      <button
                        key={tab}
                        onClick={() => setKeywordFilter(tab)}
                        className={`btn btn-sm ${isTab ? "btn-primary" : "btn-ghost"}`}
                        style={{ padding: "4px 10px", height: "auto", minHeight: "28px", textTransform: "capitalize", fontSize: "0.75rem" }}
                      >
                        {tab}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                {displayedKeywords.length === 0 ? (
                  <p style={{ margin: 0, fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                    Scan your resume to view matching ATS keywords.
                  </p>
                ) : (
                  displayedKeywords.map((kw, idx) => {
                    const isMatched = matchedKeywords.includes(kw);
                    return (
                      <span
                        key={idx}
                        className={`badge ${isMatched ? "badge-success" : "badge-danger"}`}
                        style={{ fontSize: "0.75rem", padding: "4px 10px" }}
                      >
                        {isMatched ? "✓" : "✗"} {kw}
                      </span>
                    );
                  })
                )}
              </div>
            </div>

            {/* Strengths & Improvement Suggestions */}
            <div className="card" style={{ padding: "24px" }}>
              {strengths.length > 0 && (
                <div style={{ marginBottom: "18px" }}>
                  <h4 style={{ margin: "0 0 10px 0", fontSize: "0.9375rem", color: "var(--success-700)", fontWeight: 700 }}>
                    ✅ Detected Strengths
                  </h4>
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {strengths.map((str, i) => (
                      <div
                        key={i}
                        style={{
                          display: "flex",
                          alignItems: "flex-start",
                          gap: "10px",
                          padding: "10px 12px",
                          borderRadius: "var(--radius-md)",
                          background: "var(--success-50)",
                          border: "1px solid var(--success-100)",
                          fontSize: "0.8125rem",
                          color: "var(--success-700)",
                          lineHeight: "1.5",
                        }}
                      >
                        <span>✓</span>
                        <span>{str}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <h4 style={{ margin: "0 0 14px 0", fontSize: "0.9375rem", color: "var(--text-primary)", fontWeight: 700 }}>
                💡 High-Priority ATS Recommendations
              </h4>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {suggestions.length === 0 ? (
                  <p style={{ margin: 0, fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                    Analyze your resume to receive tailored ATS improvement recommendations.
                  </p>
                ) : (
                  suggestions.map((sug, i) => (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: "10px",
                        padding: "12px",
                        borderRadius: "var(--radius-md)",
                        background: "var(--surface-secondary)",
                        border: "1px solid var(--border-light)",
                        fontSize: "0.8125rem",
                        color: "var(--text-secondary)",
                        lineHeight: "1.5",
                      }}
                    >
                      <span style={{ color: "var(--primary-600)", fontWeight: 700 }}>{i + 1}.</span>
                      <span>{sug}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
