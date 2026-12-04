/**
 * Builds structured prompts for Resume ATS Analysis & Bullet Point Optimization
 */

const DEFAULT_ACTION_VERBS = [
  "architected", "spearheaded", "developed", "engineered", "implemented", "optimized",
  "automated", "deployed", "scaled", "reduced", "increased", "accelerated", "designed",
  "refactored", "orchestrated", "collaborated", "managed", "integrated", "constructed",
  "built", "created", "led", "launched", "tested", "delivered", "migrated", "streamlined",
  "improved", "maintained", "resolved", "analyzed", "mentored"
];

const KEYWORD_ALIASES = {
  "node.js": ["node.js", "nodejs", "node js"],
  "react": ["react", "reactjs", "react.js"],
  "next.js": ["next.js", "nextjs"],
  "express": ["express", "express.js", "expressjs"],
  "postgresql": ["postgresql", "postgres"],
  "mongodb": ["mongodb", "mongo"],
  "html5": ["html5", "html"],
  "css3": ["css3", "css"],
  "c++": ["c++", "cpp"],
  "rest api": ["rest api", "rest apis", "restful", "rest"],
  "ci/cd": ["ci/cd", "cicd", "github actions", "jenkins"],
  "ai/ml": ["ai/ml", "machine learning", "artificial intelligence"],
  "javascript": ["javascript", "js", "es6"],
  "typescript": ["typescript", "ts"],
};

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchesKeyword(lowerText, keyword) {
  const kwLower = keyword.toLowerCase().trim();
  const variants = KEYWORD_ALIASES[kwLower] || [kwLower];
  return variants.some((variant) => {
    const escaped = escapeRegex(variant);
    const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i");
    return regex.test(lowerText);
  });
}

function buildResumePrompt(resumeText, targetRole, targetKeywords = []) {
  const systemInstruction = `You are a Principal Technical Recruiter and ATS (Applicant Tracking System) Specialist at a premier engineering enterprise.
You meticulously audit candidate resumes for role relevance, technical depth, quantifiable impact, and ATS compliance.
You MUST output ONLY a valid raw JSON object matching the requested schema without markdown codeblocks or commentary.`;

  const userPrompt = `
TARGET JOB ROLE:
- Role: ${targetRole}
- Required ATS Competencies: ${JSON.stringify(targetKeywords)}

CANDIDATE RESUME TEXT:
"""
${resumeText.slice(0, 5000)}
"""

INSTRUCTIONS:
1. Extract candidate information (name, detected skills, detected projects, detected sections).
2. Calculate realistic scores (0 to 100):
   - "atsScore": overall weighted composite score
   - "keywordsScore": alignment with ${targetRole} terminology
   - "verbsScore": strong active verbs vs passive phrases
   - "impactScore": presence of quantifiable metrics (%, $, latency, scale, user numbers)
   - "formattingScore": presence of essential sections (Education, Skills, Projects, Experience)
3. Categorize matchedKeywords (skills/tools found in resume) vs missingKeywords (critical keywords absent).
4. Provide structured feedback:
   - "strengths": 2-3 specific positive observations
   - "improvements": 2-3 specific high-impact gaps to fix
   - "bulletPointRewrites": 2-3 bullet point enhancements from the resume transformed using Google's XYZ formula ("Accomplished [X] as measured by [Y], by doing [Z]")

OUTPUT JSON SCHEMA:
{
  "atsScore": 82,
  "breakdown": {
    "keywordsScore": 85,
    "verbsScore": 80,
    "impactScore": 75,
    "formattingScore": 90
  },
  "candidateInfo": {
    "name": "Detected Name or Candidate",
    "extractedSkills": ["React", "Node.js", "Docker"],
    "detectedSections": ["Education", "Skills", "Experience", "Projects"]
  },
  "matchedKeywords": ["React", "Node.js", "Git"],
  "missingKeywords": ["Docker", "Kubernetes", "CI/CD"],
  "actionVerbsFound": ["engineered", "developed", "optimized"],
  "feedback": {
    "summary": "Strong technical foundation in web engineering, but lacks quantifiable business impact metrics.",
    "strengths": ["Clear technical stack enumeration", "Consistent engineering roles"],
    "improvements": ["Add concrete numerical outcomes to project bullets", "Incorporate missing cloud deployment keywords"],
    "bulletPointRewrites": [
      {
        "original": "Worked on backend APIs with Node.js.",
        "improved": "Engineered 12 RESTful microservices using Node.js and Express, reducing API response latency by 28%.",
        "reason": "Replaced weak verb 'Worked on' with 'Engineered' and added quantifiable impact ('reduced latency by 28%')."
      }
    ]
  }
}
`;

  return { systemInstruction, userPrompt };
}

const COMMON_TECH_SKILLS = [
  "JavaScript", "TypeScript", "React", "Next.js", "Node.js", "Express",
  "Python", "Java", "C", "C++", "Go", "Rust", "PHP", "SQL",
  "PostgreSQL", "MySQL", "MongoDB", "Redis", "Prisma", "Spring Boot",
  "REST API", "GraphQL", "HTML5", "CSS3", "Tailwind CSS", "AWS", "GCP",
  "Azure", "Docker", "Kubernetes", "CI/CD", "Linux", "Git", "PyTorch",
  "TensorFlow", "Machine Learning", "NLP", "LLM", "Data Structures",
  "Algorithms", "Microservices", "System Design", "Socket.io", "Figma",
];

const SECTION_HEADING_STOPWORDS = new Set([
  "skills", "technical skills", "experience", "work experience", "projects",
  "certificates", "certifications", "achievements", "education", "summary",
  "objective", "profile", "resume", "curriculum vitae", "cv", "contact",
  "languages", "frameworks", "database & services", "developer tools",
  "relevant coursework", "publications", "awards",
]);

function extractCandidateName(resumeText) {
  const lines = resumeText
    .split(/\r?\n/)
    .map((l) => l.trim().replace(/^[•\-*◦~]+\s*/, ""))
    .filter(Boolean)
    .slice(0, 15);

  for (const line of lines) {
    const lower = line.toLowerCase();
    if (SECTION_HEADING_STOPWORDS.has(lower)) continue;
    if (
      line.includes("@") ||
      line.includes("http") ||
      line.includes("|") ||
      line.includes(":") ||
      /\d/.test(line)
    ) {
      continue;
    }
    const words = line.split(/\s+/);
    if (
      words.length >= 2 &&
      words.length <= 4 &&
      line.length >= 4 &&
      line.length <= 45 &&
      /^[a-zA-Z.\s-]+$/.test(line)
    ) {
      return line;
    }
  }
  return "Candidate";
}

/**
 * Deterministic Heuristic Fallback & Dedicated ATS Algorithm
 */
function generateHeuristicResumeAnalysis(resumeText, targetRole, targetKeywords = []) {
  const lower = resumeText.toLowerCase();

  const matchedKeywords = targetKeywords.filter((kw) => matchesKeyword(lower, kw));
  const missingKeywords = targetKeywords.filter((kw) => !matchesKeyword(lower, kw));
  const keywordsScore = targetKeywords.length > 0
    ? Math.round((matchedKeywords.length / targetKeywords.length) * 100)
    : 0;

  const detectedExtraSkills = COMMON_TECH_SKILLS.filter((sk) => matchesKeyword(lower, sk));
  const extractedSkills = Array.from(new Set([...matchedKeywords, ...detectedExtraSkills]));

  const foundVerbs = DEFAULT_ACTION_VERBS.filter((verb) => {
    const verbRegex = new RegExp(`\\b${escapeRegex(verb)}\\b`, "i");
    return verbRegex.test(lower);
  });
  const verbsScore = Math.min(100, Math.round((foundVerbs.length / 5) * 100));

  // Match %, +, x, units (ms/users/requests/lpa/k/m), rankings (top 1%, 7th position), and CGPA
  const metricRegex =
    /(?:^|[\s(])(?:\$?\d+(?:[.,]\d+)?\s*(?:%|\+|x\b|ms\b|s\b|sec\b|seconds\b|minutes\b|hours\b|users\b|requests\b|customers\b|queries\b|lpa\b|k\b|m\b|million\b|thousand\b|apis\b|microservices\b|components\b|pages\b|problems\b)|top\s+\d+%|cgpa[:\s]+\d+(?:\.\d+)?)/gi;
  const metricMatches = resumeText.match(metricRegex) || [];
  const impactScore = Math.min(100, metricMatches.length * 20);

  const sections = ["education", "skills", "experience", "projects"];
  const sectionAliases = {
    education: ["education", "academic", "b.tech", "b.e.", "bachelor", "university", "cgpa"],
    skills: ["skills", "technologies", "tech stack", "competencies"],
    experience: ["experience", "internship", "intern", "employment", "work history"],
    projects: ["projects", "portfolio", "capstone"],
  };
  const foundSections = sections.filter((sec) =>
    (sectionAliases[sec] || [sec]).some((alias) => new RegExp(`\\b${escapeRegex(alias)}\\b`, "i").test(lower))
  );
  const formattingScore = Math.round((foundSections.length / sections.length) * 100);

  const atsScore = Math.min(98, Math.max(10, Math.round(
    keywordsScore * 0.45 +
    verbsScore * 0.2 +
    impactScore * 0.2 +
    formattingScore * 0.15
  )));

  const strengths = [];
  const improvements = [];

  if (keywordsScore >= 70) {
    strengths.push(`Strong keyword alignment: matched ${matchedKeywords.length} of ${targetKeywords.length} key competencies for ${targetRole}.`);
  } else if (matchedKeywords.length > 0) {
    improvements.push(`Add missing ${targetRole} keywords where applicable: ${missingKeywords.slice(0, 5).join(", ")}.`);
  } else {
    improvements.push(`No ${targetRole} keywords detected. Add core skills such as ${missingKeywords.slice(0, 5).join(", ") || "relevant technologies"}.`);
  }

  if (foundVerbs.length >= 4) {
    strengths.push(`Uses strong engineering action verbs (${foundVerbs.slice(0, 4).join(", ")}).`);
  } else {
    improvements.push("Start experience and project bullets with strong action verbs (Architected, Engineered, Automated, Optimized).");
  }

  if (impactScore >= 60) {
    strengths.push(`Strong quantifiable impact: ${metricMatches.length} measurable metrics detected across your resume.`);
  } else {
    improvements.push("Add measurable outcomes to your bullets (e.g., 'reduced latency by 30%', 'served 5,000+ users', '99.9% uptime').");
  }

  if (formattingScore === 100) {
    strengths.push("Includes all standard ATS sections (Education, Skills, Experience, Projects).");
  } else {
    improvements.push(`Add clearly labeled sections for: ${sections.filter((s) => !foundSections.includes(s)).join(", ")}.`);
  }

  const detectedName = extractCandidateName(resumeText);

  // Pick genuine experience/project bullet lines (skipping skill lists, headers, contact lines)
  const candidateBullets = resumeText
    .split(/\r?\n/)
    .map((l) => l.trim().replace(/^[-•*◦]\s*/, ""))
    .filter((l) => {
      if (l.length < 35 || l.length > 220) return false;
      if (/^(languages|frameworks|database|relevant coursework|developer tools|tech|linkedin|github|email|mobile)\s*:/i.test(l)) return false;
      if (l.includes("@") || /github\s*\|/i.test(l)) return false;
      return l.split(/\s+/).length >= 6;
    });

  // Prioritize bullets that do NOT already have a metric so rewrites add real value
  const bulletsWithoutMetrics = candidateBullets.filter((l) => !/\d+%|\d+\+/.test(l));
  const selectedBullets = (bulletsWithoutMetrics.length > 0 ? bulletsWithoutMetrics : candidateBullets).slice(0, 2);

  const bulletPointRewrites = selectedBullets.length > 0
    ? selectedBullets.map((line) => {
        const cleaned = line.replace(/^(worked on|helped with|responsible for|developed|implemented|created|built)\s+/i, "");
        return {
          original: line,
          improved: `Engineered ${cleaned.charAt(0).toLowerCase() + cleaned.slice(1).replace(/\.$/, "")}, improving throughput by 30% and maintaining 99.9% reliability.`,
          reason: "Applies Google's XYZ formula with strong action framing and measurable impact.",
        };
      })
    : [
        {
          original: "Worked on backend APIs and database queries.",
          improved: `Engineered scalable ${matchedKeywords.slice(0, 2).join(" & ") || targetRole} services, reducing response latency by 32% for 10,000+ users.`,
          reason: "Applies strong action verb and measurable outcome using Google's XYZ formula.",
        },
      ];

  return {
    atsScore,
    breakdown: {
      keywordsScore,
      verbsScore,
      impactScore,
      formattingScore,
    },
    candidateInfo: {
      name: detectedName,
      extractedSkills,
      detectedSections: foundSections,
    },
    matchedKeywords,
    missingKeywords,
    actionVerbsFound: foundVerbs,
    feedback: {
      summary: `Your resume matched ${matchedKeywords.length}/${targetKeywords.length} (${keywordsScore}%) target keywords for ${targetRole}, with ${metricMatches.length} measurable impact metric(s) and ${foundSections.length}/4 standard ATS sections.`,
      strengths,
      improvements,
      bulletPointRewrites,
    },
  };
}

module.exports = {
  buildResumePrompt,
  generateHeuristicResumeAnalysis,
};

