import Link from "next/link";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar/Navbar";
import Footer from "@/components/Footer/Footer";
import styles from "./info.module.css";

const INFO_PAGES = {
  features: {
    category: "Product",
    title: "Platform Features",
    subtitle:
      "Everything students, mentors, and career teams need to analyze resumes, close skill gaps, and build structured learning roadmaps.",
    sections: [
      {
        heading: "AI Resume & ATS Analyzer",
        text: "Upload your PDF or DOCX resume to receive an ATS compatibility score, extracted skill inventory, and concrete phrasing improvements tailored to your target role.",
        bullets: [
          "Automatic parsing for PDF and DOCX resumes",
          "Target-role ATS keyword & section completeness checks",
          "AI-powered feedback with heuristic fallback reliability",
        ],
      },
      {
        heading: "Skill-Gap & Career Matching",
        text: "Compare your current technical and soft skills against curated role benchmarks to identify high-impact gaps before applying.",
        bullets: [
          "Match scoring across target engineering, data, and product tracks",
          "Prioritized missing skills ranked by role importance",
          "Direct links to curated learning modules and internships",
        ],
      },
      {
        heading: "Interactive Roadmaps & Mentor Reviews",
        text: "Track week-by-week milestones while mentors review student progress and provide structured guidance.",
        bullets: [
          "Student dashboard with real-time progress tracking",
          "Mentor portal to inspect student roadmaps and leave feedback",
          "Admin portal for managing careers, courses, and opportunities",
        ],
      },
    ],
  },
  pricing: {
    category: "Product",
    title: "Simple, Transparent Pricing",
    subtitle:
      "Designed for students, faculty mentors, and academic institutions to get started without friction.",
    sections: [
      {
        heading: "Student Starter — Free",
        text: "Core career guidance tools available at no cost so every student can plan their next step.",
        bullets: [
          "Profile & skill inventory builder",
          "Career path exploration and role comparisons",
          "AI Resume ATS analysis & personalized roadmap generation",
        ],
      },
      {
        heading: "Mentor & Campus Cohorts",
        text: "Dedicated workspaces for faculty advisors, placement cells, and bootcamps managing student cohorts.",
        bullets: [
          "Assigned student roster and roadmap visibility",
          "Structured feedback threads and progress monitoring",
          "Centralized catalog management for careers and opportunities",
        ],
      },
    ],
  },
  integrations: {
    category: "Product",
    title: "Integrations & AI Providers",
    subtitle:
      "PathFinder AI connects with modern LLM providers and document parsers to keep resume and roadmap analysis fast and resilient.",
    sections: [
      {
        heading: "Multi-Provider AI Engine",
        text: "Configure your preferred free or production API keys in the backend environment with automatic fallback.",
        bullets: [
          "Google Gemini integration for resume parsing and career advice",
          "Groq high-speed inference support for low-latency analysis",
          "Built-in Heuristic ATS Matcher fallback when external APIs are unavailable",
        ],
      },
      {
        heading: "Document & Data Layer",
        text: "Built on a clean REST API with MongoDB persistence and JWT authentication.",
        bullets: [
          "PDF & DOCX text extraction pipeline",
          "JWT access & refresh token session management",
          "Role-based access control for Student, Mentor, and Admin portals",
        ],
      },
    ],
  },
  changelog: {
    category: "Product",
    title: "Changelog",
    subtitle:
      "Recent platform improvements, UI refinements, and backend reliability updates.",
    sections: [
      {
        heading: "Minimalist SaaS UI Redesign",
        text: "Refreshed the landing page, login/signup flows, and dashboard tokens with a clean white and soft-gray layout, crisp purple accents, and responsive navigation.",
        bullets: [
          "New landing page with vertical 01–04 workflow timeline and interactive call scheduler",
          "Redesigned authentication pages with vector illustrations",
          "Dedicated informational pages for all footer resources",
        ],
      },
      {
        heading: "AI Provider & Auth Enhancements",
        text: "Improved AI provider configuration and development workflow ergonomics.",
        bullets: [
          "Multi-provider support with Gemini, Groq, and Heuristic ATS fallback",
          "Development quick-login presets for Student, Mentor, and Admin testing",
          "End-to-end verification across student, mentor, and admin dashboards",
        ],
      },
    ],
  },
  documentation: {
    category: "Resources",
    title: "Documentation",
    subtitle:
      "Learn how to set up your profile, run resume checks, and collaborate across student, mentor, and admin roles.",
    sections: [
      {
        heading: "Getting Started as a Student",
        text: "Create an account on the Sign Up page, select the Student role, and complete your skill profile to unlock personalized career matches.",
        bullets: [
          "Step 1: Add your skills, interests, and target career goals in Profile",
          "Step 2: Upload a resume in Resume Analyzer for ATS scoring",
          "Step 3: Follow your Roadmap and apply to matching Opportunities",
        ],
      },
      {
        heading: "Mentor & Admin Workflows",
        text: "Mentors can inspect assigned students and share actionable feedback, while Admins curate careers, learning resources, and user roles.",
        bullets: [
          "Mentor Portal (/mentor): View student roster and submit feedback",
          "Admin Portal (/admin): Manage users, careers, courses, and analytics",
        ],
      },
    ],
  },
  blog: {
    category: "Resources",
    title: "Career Blog",
    subtitle:
      "Practical guides on ATS-friendly resumes, skill-gap planning, and breaking into modern tech roles.",
    sections: [
      {
        heading: "Writing an ATS-Ready Engineering Resume",
        text: "Applicant Tracking Systems look for clear section headers, measurable impact, and role-relevant technical keywords.",
        bullets: [
          "Lead bullet points with action verbs and concrete outcomes",
          "Keep formatting single-column without complex tables or graphics",
          "Align project descriptions with the skills listed in target job descriptions",
        ],
      },
      {
        heading: "Closing Skill Gaps Without Burnout",
        text: "Focus on the highest-leverage missing skills for your target role rather than trying to learn every framework at once.",
        bullets: [
          "Pick one target role and benchmark your current skill coverage",
          "Build one portfolio project that demonstrates each missing core skill",
          "Review your roadmap weekly with a mentor or peer",
        ],
      },
    ],
  },
  skills: {
    category: "Resources",
    title: "Skill Library",
    subtitle:
      "Explore the core technical and professional competencies mapped across PathFinder AI career tracks.",
    sections: [
      {
        heading: "Software & Web Engineering",
        text: "Foundational and production skills for frontend, backend, and full-stack engineering roles.",
        bullets: [
          "Frontend: JavaScript, TypeScript, React, Next.js, HTML/CSS, Accessibility",
          "Backend: Node.js, Express, Python, REST APIs, Authentication, SQL & NoSQL",
          "DevOps & Tooling: Git, Docker, CI/CD, Testing, Cloud Deployment",
        ],
      },
      {
        heading: "Data, AI & Product",
        text: "Analytical and product-focused skills for data science, machine learning, and product roles.",
        bullets: [
          "Data & ML: Python, Pandas, SQL, Statistics, Model Evaluation, Prompt Engineering",
          "Product & Design: User Research, Roadmapping, Wireframing, Metrics Analysis",
        ],
      },
    ],
  },
  api: {
    category: "Resources",
    title: "API Reference",
    subtitle:
      "Overview of the REST endpoints powering authentication, student profiles, AI resume analysis, and mentor workflows.",
    sections: [
      {
        heading: "Authentication & User Endpoints",
        text: "All protected endpoints accept a Bearer JWT access token in the Authorization header.",
        bullets: [
          "POST /api/auth/register — Create a student or mentor account",
          "POST /api/auth/login — Authenticate and receive access & refresh tokens",
          "GET /api/auth/me — Fetch the authenticated user profile",
        ],
      },
      {
        heading: "Career, Resume & Mentor Endpoints",
        text: "Role-scoped endpoints power the Student, Mentor, and Admin dashboards.",
        bullets: [
          "GET /api/careers — List curated career paths and skill benchmarks",
          "POST /api/resume/analyze — Analyze uploaded resume text or file",
          "GET /api/roadmap & PATCH /api/roadmap — Track and update roadmap milestones",
          "GET /api/mentor/students — Mentor view of assigned students",
        ],
      },
    ],
  },
  about: {
    category: "Company",
    title: "About PathFinder AI",
    subtitle:
      "We help students and early-career builders turn uncertain career choices into clear, measurable learning roadmaps.",
    sections: [
      {
        heading: "Our Mission",
        text: "Choosing a career path and preparing for technical roles shouldn't feel like guesswork. PathFinder AI combines structured skill benchmarks, resume analysis, and mentor guidance in one focused workspace.",
        bullets: [
          "Clarity over noise: actionable skill gaps instead of generic advice",
          "Built for collaboration between students and faculty mentors",
          "Resilient architecture that works cleanly across modern web devices",
        ],
      },
      {
        heading: "Who Uses PathFinder AI",
        text: "The platform supports three dedicated workflows tailored to each stage of academic and career mentoring.",
        bullets: [
          "Students preparing resumes, portfolios, and internship applications",
          "Mentors & Faculty advising cohorts and reviewing student roadmaps",
          "Admins curating career tracks, learning resources, and opportunities",
        ],
      },
    ],
  },
  contact: {
    category: "Company",
    title: "Contact Us",
    subtitle:
      "Have a question about campus onboarding, mentorship workflows, or technical setup? Reach out or schedule a call.",
    sections: [
      {
        heading: "Get in Touch",
        text: "You can book a preferred date and time slot directly from our landing page scheduler or reach our team via email.",
        bullets: [
          "General & Campus Inquiries: support@pathfinder.ai",
          "Mentorship & Cohort Setup: Schedule a call from the Home page Contact section",
        ],
      },
    ],
  },
  careers: {
    category: "Company",
    title: "Careers at PathFinder AI",
    subtitle:
      "We care about clean software engineering, thoughtful design, and empowering learners everywhere.",
    sections: [
      {
        heading: "How We Work",
        text: "We build focused tools with fast iteration cycles, clear documentation, and direct feedback from students and mentors.",
        bullets: [
          "Full-stack JavaScript / Next.js & Node.js engineering",
          "Applied AI workflows for resume evaluation and career matching",
          "Human-centered UI design focused on clarity and accessibility",
        ],
      },
    ],
  },
  privacy: {
    category: "Legal",
    title: "Privacy Policy",
    subtitle:
      "How PathFinder AI handles your account details, uploaded resumes, and career roadmap data.",
    sections: [
      {
        heading: "Data We Collect",
        text: "We store only the information needed to provide personalized career recommendations and mentor collaboration.",
        bullets: [
          "Account details: name, email address, and selected role",
          "Profile & roadmap data: skills, career targets, and milestone progress",
          "Uploaded resumes submitted for ATS and skill-gap analysis",
        ],
      },
      {
        heading: "How Data Is Used",
        text: "Your data is used strictly to generate your career insights, display progress in your dashboard, and share roadmap status with your assigned mentor.",
        bullets: [
          "We do not sell student or mentor personal information",
          "Authentication tokens are scoped to your active session",
        ],
      },
    ],
  },
  terms: {
    category: "Legal",
    title: "Terms of Service",
    subtitle:
      "Guidelines for using the PathFinder AI platform responsibly.",
    sections: [
      {
        heading: "Acceptable Use",
        text: "Accounts are intended for individual career planning, educational mentoring, and authorized cohort administration.",
        bullets: [
          "Keep your login credentials secure and accurate",
          "AI-generated resume and career suggestions are advisory tools",
          "Respect role boundaries across student, mentor, and admin portals",
        ],
      },
    ],
  },
  cookies: {
    category: "Legal",
    title: "Cookie & Storage Policy",
    subtitle:
      "Information about session storage and cookies used by PathFinder AI.",
    sections: [
      {
        heading: "Essential Session Storage",
        text: "PathFinder AI uses browser storage strictly for authentication state and user preferences so you stay signed in securely.",
        bullets: [
          "Access token & user role state stored for authenticated API requests",
          "No third-party advertising trackers",
        ],
      },
    ],
  },
};

const SIDEBAR_GROUPS = [
  {
    title: "Product",
    items: [
      { slug: "features", label: "Features" },
      { slug: "pricing", label: "Pricing" },
      { slug: "integrations", label: "Integrations" },
      { slug: "changelog", label: "Changelog" },
    ],
  },
  {
    title: "Resources",
    items: [
      { slug: "documentation", label: "Documentation" },
      { slug: "blog", label: "Career Blog" },
      { slug: "skills", label: "Skill Library" },
      { slug: "api", label: "API Reference" },
    ],
  },
  {
    title: "Company & Legal",
    items: [
      { slug: "about", label: "About Us" },
      { slug: "contact", label: "Contact" },
      { slug: "careers", label: "Careers" },
      { slug: "privacy", label: "Privacy Policy" },
      { slug: "terms", label: "Terms" },
      { slug: "cookies", label: "Cookies" },
    ],
  },
];

export function generateStaticParams() {
  return Object.keys(INFO_PAGES).map((slug) => ({ slug }));
}

export default async function InfoPage({ params }) {
  const { slug } = await params;
  const page = INFO_PAGES[slug];

  if (!page) {
    notFound();
  }

  return (
    <div className={styles.infoPage}>
      <Navbar />

      <header className={styles.heroHeader}>
        <div className="container">
          <div className={styles.heroInner}>
            <span className={styles.categoryPill}>{page.category}</span>
            <h1 className={styles.pageTitle}>{page.title}</h1>
            <p className={styles.pageSubtitle}>{page.subtitle}</p>
          </div>
        </div>
      </header>

      <main className={styles.mainBody}>
        <div className="container">
          <div className={styles.layoutGrid}>
            <aside className={styles.sideNav} aria-label="Information pages">
              {SIDEBAR_GROUPS.map((group) => (
                <div key={group.title} className={styles.sideGroup}>
                  <div className={styles.sideGroupTitle}>{group.title}</div>
                  {group.items.map((item) => (
                    <Link
                      key={item.slug}
                      href={`/info/${item.slug}`}
                      className={`${styles.sideLink} ${
                        item.slug === slug ? styles.sideLinkActive : ""
                      }`}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              ))}
            </aside>

            <div className={styles.contentColumn}>
              {page.sections.map((section) => (
                <section key={section.heading} className={styles.sectionCard}>
                  <h2 className={styles.sectionHeading}>{section.heading}</h2>
                  <p className={styles.sectionText}>{section.text}</p>
                  {section.bullets && section.bullets.length > 0 && (
                    <ul className={styles.bulletList}>
                      {section.bullets.map((bullet) => (
                        <li key={bullet} className={styles.bulletItem}>
                          <span className={styles.bulletDot} />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}

              <div className={styles.ctaBanner}>
                <div>
                  <h3 className={styles.ctaTitle}>
                    Ready to explore PathFinder AI?
                  </h3>
                  <p className={styles.ctaDesc}>
                    Sign up free or return to the home page to get started.
                  </p>
                </div>
                <div className={styles.ctaActions}>
                  <Link href="/signup" className={styles.primaryBtn}>
                    Get Started Free
                  </Link>
                  <Link href="/" className={styles.secondaryBtn}>
                    Back to Home
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
