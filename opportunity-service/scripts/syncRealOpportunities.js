const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });
const { neon } = require("@neondatabase/serverless");

const KNOWN_SKILLS = [
  "JavaScript", "TypeScript", "React", "Next.js", "Node.js", "Express",
  "Python", "Java", "C++", "Go", "Rust", "Ruby", "Scala", "SQL",
  "PostgreSQL", "MySQL", "MongoDB", "Redis", "Kafka", "Spark", "GraphQL",
  "REST API", "AWS", "GCP", "Azure", "Docker", "Kubernetes", "Terraform",
  "CI/CD", "Linux", "Git", "PyTorch", "TensorFlow", "Machine Learning",
  "NLP", "LLM", "Data Structures", "Algorithms", "Microservices",
  "System Design", "Distributed Systems", "Spring Boot", "Security",
];

const INDIA_LOCATION_REGEX =
  /\b(india|bengaluru|bangalore|hyderabad|pune|mumbai|gurugram|gurgaon|noida|chennai|delhi|kolkata|ahmedabad)\b/i;

const TECH_TITLE_REGEX =
  /\b(software|engineer|developer|sde|data\s+scientist|data\s+engineer|data\s+analyst|cloud|devops|ai|ml|machine\s+learning|frontend|front-end|backend|back-end|full.?stack|product\s+manager|qa|security|sre|architect|ios|android|intern|systems|platform)\b/i;

const GREENHOUSE_COMPANIES = [
  { name: "Stripe", slug: "stripe" },
  { name: "Databricks", slug: "databricks" },
  { name: "MongoDB", slug: "mongodb" },
  { name: "Razorpay", slug: "razorpaysoftwareprivatelimited" },
  { name: "Rubrik", slug: "rubrik" },
  { name: "Cloudflare", slug: "cloudflare" },
  { name: "Elastic", slug: "elastic" },
  { name: "Confluent", slug: "confluent" },
  { name: "Harness", slug: "harness" },
  { name: "Cohesity", slug: "cohesity" },
  { name: "GitLab", slug: "gitlab" },
  { name: "Airbnb", slug: "airbnb" },
  { name: "Coinbase", slug: "coinbase" },
  { name: "Twilio", slug: "twilio" },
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

function extractSkills(text = "") {
  const lower = text.toLowerCase();
  const found = [];
  for (const skill of KNOWN_SKILLS) {
    const escaped = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i");
    if (regex.test(lower)) {
      found.push(skill);
    }
    if (found.length >= 8) break;
  }
  return found.length > 0 ? found : ["Data Structures", "Algorithms", "System Design", "Git"];
}

function inferExperienceLevel(title = "") {
  const lower = title.toLowerCase();
  if (/\b(intern|internship|university\s+grad|new\s+grad|fresher|trainee|apprentice)\b/.test(lower)) {
    return "fresher";
  }
  if (/\b(senior|sr\.?|staff|principal|lead|manager|director|architect|iii|iv)\b/.test(lower)) {
    return "mid_senior";
  }
  return "entry_level";
}

function inferOpportunityType(title = "") {
  return /\b(intern|internship)\b/i.test(title) ? "internship" : "job";
}

async function fetchAmazonIndia() {
  const url =
    "https://www.amazon.jobs/en/search.json?country=IND&category[]=software-development&result_limit=15";
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!res.ok) throw new Error(`Amazon HTTP ${res.status}`);
  const data = await res.json();
  const jobs = Array.isArray(data.jobs) ? data.jobs : [];

  return jobs
    .filter((j) => TECH_TITLE_REGEX.test(j.title || ""))
    .map((j) => {
      const desc = stripHtml(j.description_short || j.basic_qualifications || "").slice(0, 500);
      const loc = j.normalized_location || j.city || "Bengaluru / Hyderabad, India";
      return {
        title: (j.title || "").trim().slice(0, 250),
        company: "Amazon",
        company_logo: null,
        opportunity_type: inferOpportunityType(j.title),
        location: loc.slice(0, 145),
        is_remote: /remote|virtual/i.test(loc),
        experience_level: inferExperienceLevel(j.title),
        stipend_or_ctc: "Competitive / Market (INR)",
        description: desc || `${j.title} at Amazon India`,
        required_skills: extractSkills(`${j.title} ${j.basic_qualifications || ""} ${desc}`),
        apply_url: j.job_path ? `https://www.amazon.jobs${j.job_path}` : "https://www.amazon.jobs",
        deadline: null,
      };
    });
}

async function fetchAtlassianIndia() {
  const res = await fetch("https://www.atlassian.com/endpoint/careers/listings", {
    headers: { "User-Agent": "Mozilla/5.0" },
  });
  if (!res.ok) throw new Error(`Atlassian HTTP ${res.status}`);
  const jobs = await res.json();
  if (!Array.isArray(jobs)) return [];

  return jobs
    .filter((j) => {
      const locStr = JSON.stringify(j.locations || "");
      return INDIA_LOCATION_REGEX.test(locStr) && TECH_TITLE_REGEX.test(j.title || "");
    })
    .slice(0, 5)
    .map((j) => {
      const loc = Array.isArray(j.locations) && j.locations.length > 0 ? j.locations[0] : "Bengaluru, India";
      const desc = stripHtml(j.overview || j.responsibilities || "").slice(0, 500);
      return {
        title: (j.title || "").trim().slice(0, 250),
        company: "Atlassian",
        company_logo: null,
        opportunity_type: inferOpportunityType(j.title),
        location: String(loc).slice(0, 145),
        is_remote: /remote/i.test(String(loc)),
        experience_level: inferExperienceLevel(j.title),
        stipend_or_ctc: "Competitive / Market (INR)",
        description: desc || `${j.title} at Atlassian India`,
        required_skills: extractSkills(`${j.title} ${desc}`),
        apply_url: j.applyUrl || "https://www.atlassian.com/company/careers",
        deadline: null,
      };
    });
}

async function fetchGreenhouseCompanyIndia({ name, slug }) {
  const url = `https://boards-api.greenhouse.io/v1/boards/${slug}/jobs?content=true`;
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!res.ok) throw new Error(`${name} Greenhouse HTTP ${res.status}`);
  const data = await res.json();
  const jobs = Array.isArray(data.jobs) ? data.jobs : [];

  return jobs
    .filter((j) => {
      const loc = j.location?.name || "";
      return INDIA_LOCATION_REGEX.test(loc) && TECH_TITLE_REGEX.test(j.title || "");
    })
    .slice(0, 4)
    .map((j) => {
      const desc = stripHtml(j.content || "").slice(0, 500);
      const loc = (j.location?.name || "India").trim();
      return {
        title: (j.title || "").trim().slice(0, 250),
        company: name,
        company_logo: null,
        opportunity_type: inferOpportunityType(j.title),
        location: loc.slice(0, 145),
        is_remote: /remote/i.test(loc),
        experience_level: inferExperienceLevel(j.title),
        stipend_or_ctc: "Competitive / Market (INR)",
        description: desc || `${j.title} at ${name} (${loc})`,
        required_skills: extractSkills(`${j.title} ${desc}`),
        apply_url: j.absolute_url,
        deadline: null,
      };
    });
}

async function fetchCredIndia() {
  const res = await fetch("https://api.lever.co/v0/postings/cred", {
    headers: { "User-Agent": "Mozilla/5.0" },
  });
  if (!res.ok) throw new Error(`CRED HTTP ${res.status}`);
  const jobs = await res.json();
  if (!Array.isArray(jobs)) return [];

  return jobs
    .filter((j) => TECH_TITLE_REGEX.test(j.text || ""))
    .slice(0, 4)
    .map((j) => {
      const loc = j.categories?.location || "Bengaluru, India";
      const desc = stripHtml(j.descriptionPlain || j.description || "").slice(0, 500);
      return {
        title: (j.text || "").trim().slice(0, 250),
        company: "CRED",
        company_logo: null,
        opportunity_type: inferOpportunityType(j.text),
        location: loc.slice(0, 145),
        is_remote: /remote/i.test(loc),
        experience_level: inferExperienceLevel(j.text),
        stipend_or_ctc: "Competitive / Market (INR)",
        description: desc || `${j.text} at CRED`,
        required_skills: extractSkills(`${j.text} ${desc}`),
        apply_url: j.hostedUrl,
        deadline: null,
      };
    });
}

async function syncRealOpportunities() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured in .env");
  }

  console.log("🌐 Fetching real Indian tech opportunities from official company boards...");
  const tasks = [
    fetchAmazonIndia(),
    fetchAtlassianIndia(),
    fetchCredIndia(),
    ...GREENHOUSE_COMPANIES.map((c) => fetchGreenhouseCompanyIndia(c)),
  ];

  const settled = await Promise.allSettled(tasks);
  const perCompanyBuckets = [];

  for (const r of settled) {
    if (r.status === "fulfilled" && r.value.length > 0) {
      perCompanyBuckets.push(r.value);
    } else if (r.status === "rejected") {
      console.warn("⚠️ Source warning:", r.reason.message);
    }
  }

  // Round-robin across companies (up to 3 roles per company) to get 25-30 diverse roles
  const selected = [];
  const seenKeys = new Set();
  for (let round = 0; round < 3 && selected.length < 30; round++) {
    for (const bucket of perCompanyBuckets) {
      if (selected.length >= 30) break;
      const item = bucket[round];
      if (!item || !item.apply_url) continue;
      const key = `${item.company}::${item.title}`.toLowerCase();
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        selected.push(item);
      }
    }
  }

  if (selected.length < 15) {
    throw new Error(`Expected at least 15 real Indian opportunities, got ${selected.length}.`);
  }

  const sql = neon(process.env.DATABASE_URL);
  console.log(`🧹 Replacing existing rows with ${selected.length} real Indian tech opportunities...`);

  await sql`DELETE FROM opportunities`;

  for (const opp of selected) {
    await sql`
      INSERT INTO opportunities (
        title, company, company_logo, opportunity_type, location, is_remote,
        experience_level, stipend_or_ctc, description, required_skills, apply_url, deadline
      ) VALUES (
        ${opp.title}, ${opp.company}, ${opp.company_logo}, ${opp.opportunity_type},
        ${opp.location}, ${opp.is_remote}, ${opp.experience_level},
        ${opp.stipend_or_ctc}, ${opp.description}, ${opp.required_skills}, ${opp.apply_url}, ${opp.deadline}
      )
    `;
  }

  const companiesCount = new Set(selected.map((o) => o.company)).size;
  console.log(`✅ Synced ${selected.length} real Indian opportunities across ${companiesCount} companies!`);
  for (const opp of selected) {
    console.log(`   - [${opp.company}] ${opp.title} (${opp.experience_level}, ${opp.location})`);
  }
}

syncRealOpportunities()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("❌ Sync failed:", err);
    process.exit(1);
  });
