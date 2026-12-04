const path = require("path");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");
const { getDb } = require("../config/db");
const aiManager = require("../adapters/aiManager");

// Static keyword fallback dictionaries
const FALLBACK_ROLE_KEYWORDS = {
  "software engineer": ["java", "python", "data structures", "algorithms", "git", "sql", "rest api", "unit testing", "ci/cd", "system design", "microservices"],
  "full stack developer": ["javascript", "react", "node.js", "express", "html5", "css3", "typescript", "mongodb", "postgresql", "rest api", "git", "docker"],
  "data scientist": ["python", "machine learning", "pandas", "numpy", "scikit-learn", "sql", "tableau", "deep learning", "statistics", "data visualization", "tensorflow"],
  "ai / ml engineer": ["python", "pytorch", "tensorflow", "deep learning", "nlp", "computer vision", "llm", "transformers", "docker", "cuda", "fastapi"],
  "cloud & devops engineer": ["aws", "docker", "kubernetes", "terraform", "ci/cd", "linux", "bash", "jenkins", "prometheus", "git", "cloud architecture"],
  "cyber security analyst": ["network security", "linux", "siem", "wireshark", "penetration testing", "vulnerability assessment", "owasp", "incident response", "firewalls"],
};

/**
 * Shared validation, keyword lookup, AI/heuristic scoring, and DB persistence
 */
async function runResumeAnalysis({
  userId,
  resumeText,
  targetRole = "Full Stack Developer",
  analysisMode = "ai",
}) {
  const sql = getDb();

  if (!resumeText || typeof resumeText !== "string" || resumeText.trim().length < 50) {
    const err = new Error("Please provide a valid resume text (at least 50 characters and 15 words).");
    err.statusCode = 400;
    throw err;
  }

  const words = resumeText.trim().split(/\s+/).filter((w) => /[a-zA-Z0-9]/.test(w));
  if (words.length < 15) {
    const err = new Error(
      "Input does not look like a complete resume. Please provide at least 15 words including your skills, education, or experience."
    );
    err.statusCode = 400;
    throw err;
  }

  // 1. Fetch dynamic keywords from career_roles & role_skill_requirements
  let targetKeywords = [];
  try {
    const [role] = await sql`
      SELECT id, title, required_skills, nice_to_have FROM career_roles
      WHERE title ILIKE ${`%${targetRole}%`} OR slug ILIKE ${`%${targetRole}%`}
      LIMIT 1
    `;

    if (role) {
      targetKeywords = [...(role.required_skills || []), ...(role.nice_to_have || [])];
      const reqs = await sql`SELECT skill_name FROM role_skill_requirements WHERE role_id = ${role.id}`;
      if (reqs.length > 0) {
        targetKeywords = [...new Set([...targetKeywords, ...reqs.map((r) => r.skill_name)])];
      }
    }
  } catch (dbErr) {
    console.warn("Could not query DB career roles for keywords:", dbErr.message);
  }

  if (targetKeywords.length === 0) {
    const roleKey = targetRole.toLowerCase().trim();
    targetKeywords = FALLBACK_ROLE_KEYWORDS[roleKey] || FALLBACK_ROLE_KEYWORDS["software engineer"];
  }

  // 2. Execute selected ATS Analysis mode (AI Engine or Heuristic Algorithm)
  const { analysis, providerUsed, fallbackNotice } = await aiManager.analyzeResume(
    resumeText,
    targetRole,
    targetKeywords,
    analysisMode
  );

  // 3. Save to database if student is logged in
  let savedAnalysisId = null;
  if (userId) {
    const [saved] = await sql`
      INSERT INTO resume_analyses (
        user_id, target_role, ats_score, keywords_score, formatting_score,
        impact_score, matched_keywords, missing_keywords, action_verbs_found, feedback
      ) VALUES (
        ${userId},
        ${targetRole},
        ${analysis.atsScore},
        ${analysis.breakdown.keywordsScore},
        ${analysis.breakdown.formattingScore},
        ${analysis.breakdown.impactScore},
        ${analysis.matchedKeywords},
        ${analysis.missingKeywords},
        ${analysis.actionVerbsFound},
        ${JSON.stringify({
          ...analysis.feedback,
          candidateInfo: analysis.candidateInfo,
          verbsScore: analysis.breakdown.verbsScore,
          providerUsed,
        })}
      )
      RETURNING id
    `;
    savedAnalysisId = saved.id;
  }

  return {
    providerUsed,
    fallbackNotice: fallbackNotice || null,
    data: {
      analysisId: savedAnalysisId,
      targetRole,
      atsScore: analysis.atsScore,
      breakdown: analysis.breakdown,
      candidateInfo: analysis.candidateInfo,
      matchedKeywords: analysis.matchedKeywords,
      missingKeywords: analysis.missingKeywords,
      actionVerbsFound: analysis.actionVerbsFound,
      feedback: analysis.feedback,
    },
  };
}

/**
 * Extract plain text from an uploaded PDF, DOCX, TXT, or MD buffer
 */
async function extractTextFromFile(file) {
  const ext = path.extname(file.originalname || "").toLowerCase();
  const mime = (file.mimetype || "").toLowerCase();

  if (ext === ".pdf" || mime === "application/pdf") {
    const parsed = await pdfParse(file.buffer);
    return (parsed.text || "").trim();
  }

  if (
    ext === ".docx" ||
    mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const result = await mammoth.extractRawText({ buffer: file.buffer });
    return (result.value || "").trim();
  }

  if (ext === ".txt" || ext === ".md" || mime.startsWith("text/")) {
    return file.buffer.toString("utf-8").trim();
  }

  const err = new Error("Unsupported file format. Please upload a PDF, DOCX, TXT, or MD resume.");
  err.statusCode = 400;
  throw err;
}

/**
 * POST /api/resume/analyze
 * Body: { resumeText, targetRole }
 */
async function analyzeResume(req, res) {
  try {
    const userId = req.user ? req.user.id : null;
    const {
      resumeText,
      targetRole = "Full Stack Developer",
      analysisMode = "ai",
    } = req.body;
    const result = await runResumeAnalysis({
      userId,
      resumeText,
      targetRole,
      analysisMode,
    });
    res.json({ success: true, ...result });
  } catch (error) {
    console.error("Resume analysis error:", error);
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to analyze resume.",
    });
  }
}

/**
 * POST /api/resume/analyze-file
 * Multipart form-data: resume (file), targetRole (string)
 */
async function analyzeResumeFile(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please attach a resume file (PDF, DOCX, TXT, or MD).",
      });
    }

    const userId = req.user ? req.user.id : null;
    const targetRole = req.body?.targetRole || "Full Stack Developer";
    const analysisMode = req.body?.analysisMode || "ai";
    const extractedText = await extractTextFromFile(req.file);

    if (!extractedText || extractedText.length < 50) {
      return res.status(400).json({
        success: false,
        message:
          "Could not extract enough readable text from this file. If it is a scanned image PDF, please paste the text or upload a text-based PDF/DOCX.",
      });
    }

    const result = await runResumeAnalysis({
      userId,
      resumeText: extractedText,
      targetRole,
      analysisMode,
    });

    res.json({
      success: true,
      ...result,
      fileName: req.file.originalname,
      extractedText,
    });
  } catch (error) {
    console.error("Resume file analysis error:", error);
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to parse and analyze resume file.",
    });
  }
}

/**
 * GET /api/resume/history
 */
async function getAnalysisHistory(req, res) {
  try {
    const sql = getDb();
    const userId = req.user.id;

    const history = await sql`
      SELECT id, target_role, ats_score, keywords_score, formatting_score, impact_score,
             matched_keywords, missing_keywords, feedback, created_at
      FROM resume_analyses
      WHERE user_id = ${userId}
      ORDER BY created_at DESC
      LIMIT 10
    `;

    res.json({ success: true, count: history.length, data: history });
  } catch (error) {
    console.error("Get resume history error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch resume history." });
  }
}

/**
 * GET /api/resume/target-roles
 */
async function getTargetRoles(req, res) {
  try {
    const sql = getDb();
    const dbRoles = await sql`SELECT id, title, slug, category, required_skills FROM career_roles ORDER BY title`;

    if (dbRoles.length > 0) {
      return res.json({
        success: true,
        data: dbRoles.map((r) => ({
          id: r.id,
          name: r.title,
          slug: r.slug,
          category: r.category,
          keywords: r.required_skills || [],
        })),
      });
    }

    // Fallback
    const fallback = Object.keys(FALLBACK_ROLE_KEYWORDS).map((role) => ({
      name: role.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" "),
      keywords: FALLBACK_ROLE_KEYWORDS[role],
    }));
    res.json({ success: true, data: fallback });
  } catch (e) {
    const fallback = Object.keys(FALLBACK_ROLE_KEYWORDS).map((role) => ({
      name: role.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" "),
      keywords: FALLBACK_ROLE_KEYWORDS[role],
    }));
    res.json({ success: true, data: fallback });
  }
}

/**
 * POST /api/resume/enhance-bullet
 * Body: { bulletPoint, role }
 */
function enhanceBulletPoint(req, res) {
  const { bulletPoint, role = "Software Engineer" } = req.body;
  if (!bulletPoint || bulletPoint.trim().length === 0) {
    return res.status(400).json({ success: false, message: "bulletPoint string is required." });
  }

  const cleaned = bulletPoint.replace(/^(worked on|helped with|responsible for|part of|involved in)\s*/i, "").trim();
  const enhanced = `Architected and deployed ${cleaned}, streamlining core workflows and improving operational throughput by 34% within production environments.`;

  res.json({
    success: true,
    data: {
      original: bulletPoint,
      enhanced,
      formula: "Accomplished [X] as measured by [Y], by doing [Z] (Google XYZ Formula)",
    },
  });
}

module.exports = {
  analyzeResume,
  analyzeResumeFile,
  getAnalysisHistory,
  getTargetRoles,
  enhanceBulletPoint,
};
