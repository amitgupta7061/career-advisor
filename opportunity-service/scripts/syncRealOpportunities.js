const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });
const { neon } = require("@neondatabase/serverless");

const KNOWN_SKILLS = [
  "JavaScript", "TypeScript", "React", "Next.js", "Node.js", "Express",
  "Python", "Java", "C++", "Go", "Rust", "Ruby", "PHP", "SQL",
  "PostgreSQL", "MySQL", "MongoDB", "Redis", "GraphQL", "REST API",
  "AWS", "GCP", "Azure", "Docker", "Kubernetes", "Terraform", "CI/CD",
  "Linux", "Git", "Tailwind CSS", "HTML5", "CSS3", "PyTorch",
  "TensorFlow", "Machine Learning", "NLP", "LLM", "Data Structures",
  "Algorithms", "Microservices", "System Design", "Figma", "Product Management",
];

function stripHtml(html = "") {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function extractSkills(rawTags = [], text = "") {
  const lower = text.toLowerCase();
  const found = new Set();

  for (const tag of rawTags) {
    if (typeof tag === "string" && tag.trim().length > 1 && tag.trim().length <= 32) {
      found.add(tag.trim());
    }
  }

  for (const skill of KNOWN_SKILLS) {
    const escaped = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i");
    if (regex.test(lower)) {
      found.add(skill);
    }
  }

  return Array.from(found).slice(0, 8);
}

function inferExperienceLevel(title = "") {
  const lower = title.toLowerCase();
  if (/\b(intern|internship|trainee|apprentice)\b/.test(lower)) return "fresher";
  if (/\b(junior|jr\.?|entry|associate|graduate)\b/.test(lower)) return "entry_level";
  if (/\b(senior|sr\.?|staff|principal|lead|manager|director)\b/.test(lower)) return "mid_senior";
  return "entry_level";
}

function inferOpportunityType(title = "") {
  return /\b(intern|internship)\b/i.test(title) ? "internship" : "job";
}

function isTechRole(title = "") {
  const lower = title.toLowerCase();
  return /\b(software|engineer|developer|data\s+scientist|data\s+engineer|data\s+analyst|cloud|devops|ai|ml|machine learning|frontend|front-end|backend|back-end|full.?stack|product\s+manager|qa|security|sre|architect|ios|android|web\s+developer|intern|programmer)\b/.test(
    lower
  );
}

async function fetchRemotiveJobs() {
  const res = await fetch("https://remotive.com/api/remote-jobs?category=software-dev");
  if (!res.ok) throw new Error(`Remotive HTTP ${res.status}`);
  const data = await res.json();
  const jobs = Array.isArray(data.jobs) ? data.jobs : [];

  return jobs
    .filter((j) => isTechRole(j.title, j.category, j.tags || []))
    .slice(0, 30)
    .map((j) => {
      const cleanDesc = stripHtml(j.description || "").slice(0, 500);
      return {
        title: (j.title || "").trim().slice(0, 250),
        company: (j.company_name || "Unknown Company").trim().slice(0, 250),
        company_logo: j.company_logo || null,
        opportunity_type: inferOpportunityType(j.title),
        location: (j.candidate_required_location || "Remote").trim().slice(0, 145),
        is_remote: true,
        experience_level: inferExperienceLevel(j.title),
        stipend_or_ctc: j.salary && j.salary.trim() ? j.salary.trim().slice(0, 95) : "Competitive / Market",
        description: cleanDesc || `${j.title} at ${j.company_name}`,
        required_skills: extractSkills(j.tags || [], `${j.title} ${cleanDesc}`),
        apply_url: j.url,
        deadline: null,
      };
    });
}

async function fetchArbeitnowJobs() {
  const res = await fetch("https://www.arbeitnow.com/api/job-board-api");
  if (!res.ok) throw new Error(`Arbeitnow HTTP ${res.status}`);
  const payload = await res.json();
  const jobs = Array.isArray(payload.data) ? payload.data : [];

  return jobs
    .filter((j) => isTechRole(j.title, "", j.tags || []))
    .slice(0, 30)
    .map((j) => {
      const cleanDesc = stripHtml(j.description || "").slice(0, 500);
      return {
        title: (j.title || "").trim().slice(0, 250),
        company: (j.company_name || "Unknown Company").trim().slice(0, 250),
        company_logo: null,
        opportunity_type: inferOpportunityType(j.title),
        location: (j.location || (j.remote ? "Remote" : "Europe / Hybrid")).trim().slice(0, 145),
        is_remote: Boolean(j.remote),
        experience_level: inferExperienceLevel(j.title),
        stipend_or_ctc: "Competitive / Market",
        description: cleanDesc || `${j.title} at ${j.company_name}`,
        required_skills: extractSkills(j.tags || [], `${j.title} ${cleanDesc}`),
        apply_url: j.url,
        deadline: null,
      };
    });
}

async function syncRealOpportunities() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured in .env");
  }

  console.log("🌐 Fetching real tech job opportunities from live public job boards...");
  const settled = await Promise.allSettled([
    fetchRemotiveJobs(),
    fetchArbeitnowJobs(),
  ]);

  const combined = [];
  for (const r of settled) {
    if (r.status === "fulfilled") {
      combined.push(...r.value);
    } else {
      console.warn("⚠️ Source warning:", r.reason.message);
    }
  }

  // Deduplicate by company so we get 25-30 diverse companies
  const byCompany = new Map();
  for (const item of combined) {
    if (!item.title || !item.company || !item.apply_url) continue;
    const companyKey = item.company.toLowerCase().trim();
    if (!byCompany.has(companyKey)) {
      byCompany.set(companyKey, item);
    }
    if (byCompany.size >= 28) break;
  }

  const realOpportunities = Array.from(byCompany.values());
  if (realOpportunities.length < 15) {
    throw new Error(`Expected at least 15 real opportunities, got ${realOpportunities.length}. Aborting DB replace.`);
  }

  const sql = neon(process.env.DATABASE_URL);
  console.log(`🧹 Removing dummy opportunities and inserting ${realOpportunities.length} real opportunities...`);

  await sql`DELETE FROM opportunities`;

  for (const opp of realOpportunities) {
    const skills = opp.required_skills.length > 0 ? opp.required_skills : ["Software Engineering", "Problem Solving"];
    await sql`
      INSERT INTO opportunities (
        title, company, company_logo, opportunity_type, location, is_remote,
        experience_level, stipend_or_ctc, description, required_skills, apply_url, deadline
      ) VALUES (
        ${opp.title}, ${opp.company}, ${opp.company_logo}, ${opp.opportunity_type},
        ${opp.location}, ${opp.is_remote}, ${opp.experience_level},
        ${opp.stipend_or_ctc}, ${opp.description}, ${skills}, ${opp.apply_url}, ${opp.deadline}
      )
    `;
  }

  console.log(`✅ Successfully synced ${realOpportunities.length} real opportunities from ${realOpportunities.length} companies!`);
  for (const opp of realOpportunities.slice(0, 10)) {
    console.log(`   - [${opp.company}] ${opp.title} (${opp.location}) -> ${opp.apply_url}`);
  }
}

syncRealOpportunities()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("❌ Sync failed:", err);
    process.exit(1);
  });
