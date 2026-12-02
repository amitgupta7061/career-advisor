"use client";
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar/Navbar";
import Footer from "@/components/Footer/Footer";
import styles from "./landing.module.css";

const FAQS = [
  {
    q: "How does Meridian match me with career roles?",
    a: "Meridian evaluates your verified technical skills, soft skills, academics, projects, and career preferences using both deterministic skill-benchmark scoring and AI reasoning to rank the best-fit tech roles.",
  },
  {
    q: "How does the AI-Powered Skill Gap Analysis work?",
    a: "We compare your current proficiency levels against industry requirements for any selected role, separating competencies into Missing Skills, Skills to Improve, and Ready Skills with clear action steps.",
  },
  {
    q: "Are the learning roadmaps and Resume ATS tools free?",
    a: "Yes. Students can generate multi-phase learning roadmaps (prioritizing free courses on freeCodeCamp, Coursera, and official docs) and scan resumes with the ATS Keyword & Google XYZ Bullet Enhancer for free.",
  },
  {
    q: "How do Mentors and Admins use the platform?",
    a: "Mentors get a dedicated portal to review assigned students' roadmaps, resumes, and skill gaps and send structured guidance. Admins manage users, mentor assignments, career catalogs, courses, and opportunities.",
  },
];

const DATES = ["Mon, Dec 7", "Tue, Dec 8", "Wed, Dec 9", "Thu, Dec 10", "Fri, Dec 11"];
const TIMES = ["09:00 AM", "10:30 AM", "12:00 PM", "02:30 PM", "04:00 PM", "05:30 PM", "07:00 PM", "08:30 PM"];

export default function Home() {
  const [openFaq, setOpenFaq] = useState(0);
  const [topic, setTopic] = useState("Career Path & Skill Gap Review");
  const [selectedDate, setSelectedDate] = useState(DATES[1]);
  const [selectedTime, setSelectedTime] = useState(TIMES[2]);
  const [scheduledMsg, setScheduledMsg] = useState("");
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterMsg, setNewsletterMsg] = useState("");

  const dashboardHref = useSyncExternalStore(
    (callback) => {
      window.addEventListener("storage", callback);
      window.addEventListener("meridian-auth-change", callback);
      return () => {
        window.removeEventListener("storage", callback);
        window.removeEventListener("meridian-auth-change", callback);
      };
    },
    () => {
      try {
        const token = localStorage.getItem("token");
        const rawUser = localStorage.getItem("user");
        if (token && rawUser) {
          const user = JSON.parse(rawUser);
          return user?.role === "admin"
            ? "/admin"
            : user?.role === "mentor"
            ? "/mentor"
            : "/dashboard";
        }
      } catch {}
      return null;
    },
    () => null
  );

  const handleSchedule = (e) => {
    e.preventDefault();
    setScheduledMsg(`Session requested for "${topic}" on ${selectedDate} at ${selectedTime}. Sign in as a Student to connect with your assigned Mentor!`);
  };

  const handleNewsletter = (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterMsg(`Subscribed ${newsletterEmail.trim()} to Meridian career updates!`);
    setNewsletterEmail("");
  };

  return (
    <div className={styles.landing}>
      <Navbar />

      {/* ===== HERO SECTION ===== */}
      <section className={styles.hero}>
        <div className={styles.heroContainer}>
          <div className={styles.heroContent}>
            <h1 className={styles.heroKicker}>
              Welcome To
              <span className={styles.heroBrand}>MERIDIAN</span>
            </h1>
            <p className={styles.heroSubtitle}>
              &ldquo;Meridian&rdquo; is an AI-powered platform to discover your ideal tech career, analyze skill gaps, build personalized learning roadmaps, and land top opportunities.
            </p>
            <div className={styles.heroActions}>
              {dashboardHref ? (
                <Link href={dashboardHref} className="btn btn-primary">
                  Go to Dashboard →
                </Link>
              ) : (
                <>
                  <Link href="/signup" className="btn btn-primary">
                    Get Started Free
                  </Link>
                  <Link href="/login" className="btn btn-outline">
                    Login
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className={styles.heroVisual}>
            <svg viewBox="0 0 460 320" width="100%" style={{ maxWidth: "460px" }} fill="none" aria-label="Career Collaboration Illustration">
              <ellipse cx="235" cy="165" rx="185" ry="125" fill="#F1F5F9" />
              <circle cx="155" cy="85" r="34" fill="#E0E7FF" />
              <circle cx="315" cy="95" r="38" fill="#FCE7F3" />
              {/* Center Document Card */}
              <rect x="178" y="95" width="105" height="130" rx="12" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
              <rect x="194" y="114" width="44" height="8" rx="4" fill="#6366F1" />
              <rect x="194" y="132" width="72" height="6" rx="3" fill="#CBD5E1" />
              <rect x="194" y="146" width="60" height="6" rx="3" fill="#CBD5E1" />
              <rect x="194" y="160" width="68" height="6" rx="3" fill="#CBD5E1" />
              <rect x="194" y="182" width="72" height="24" rx="6" fill="#EEF2FF" />
              <circle cx="212" cy="194" r="6" fill="#10B981" />
              <rect x="224" y="191" width="32" height="6" rx="3" fill="#6366F1" />
              {/* Left Person */}
              <circle cx="115" cy="185" r="24" fill="#EC4899" />
              <rect x="88" y="212" width="54" height="44" rx="18" fill="#4F46E5" />
              <circle cx="115" cy="158" r="14" fill="#FDBA74" />
              <rect x="118" y="192" width="36" height="22" rx="4" fill="#334155" />
              {/* Right Person */}
              <circle cx="348" cy="162" r="14" fill="#FDBA74" />
              <rect x="322" y="180" width="52" height="48" rx="14" fill="#7C3AED" />
              <rect x="308" y="216" width="80" height="8" rx="4" fill="#CBD5E1" />
              <rect x="326" y="194" width="38" height="22" rx="4" fill="#1E293B" />
              {/* Floating Badges */}
              <circle cx="265" cy="68" r="18" fill="#6366F1" />
              <path d="M258 68L263 73L273 63" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="385" cy="120" r="14" fill="#F59E0B" />
            </svg>
          </div>
        </div>
      </section>

      {/* ===== TIMELINE SECTION ("What Is It All About?") ===== */}
      <section id="about" className={styles.aboutSection}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>What Is It All About?</h2>
            <p className={styles.sectionSubtitle}>
              Four structured steps that guide you from building your student profile to landing your target role.
            </p>
          </div>

          <div className={styles.timeline}>
            {/* Step 01 */}
            <div className={styles.timelineRow}>
              <div className={styles.timelineTextRight}>
                <h3 className={styles.timelineTitle}>Build &amp; Measure Your Profile</h3>
                <p className={styles.timelineDesc}>
                  Organize your academics, technical &amp; soft skills, projects, internships, certifications, and career preferences in one repository with real-time completeness tracking.
                </p>
              </div>
              <div className={styles.timelineNode}>
                <span className={styles.timelineNumber}>01</span>
                <span className={styles.timelineDot} />
              </div>
              <div className={styles.timelineCard}>
                <svg viewBox="0 0 220 130" width="200" fill="none">
                  <rect x="25" y="15" width="170" height="100" rx="10" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="2" />
                  <circle cx="62" cy="52" r="18" fill="#E0E7FF" />
                  <circle cx="62" cy="48" r="7" fill="#6366F1" />
                  <rect x="92" y="40" width="80" height="8" rx="4" fill="#6366F1" />
                  <rect x="92" y="56" width="60" height="6" rx="3" fill="#CBD5E1" />
                  <rect x="44" y="84" width="132" height="10" rx="5" fill="#E2E8F0" />
                  <rect x="44" y="84" width="112" height="10" rx="5" fill="#10B981" />
                </svg>
              </div>
            </div>

            {/* Step 02 */}
            <div className={styles.timelineRow}>
              <div className={styles.timelineCard}>
                <svg viewBox="0 0 220 130" width="200" fill="none">
                  <rect x="25" y="15" width="170" height="100" rx="10" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="2" />
                  <rect x="45" y="34" width="54" height="14" rx="7" fill="#DCFCE7" />
                  <rect x="108" y="34" width="66" height="14" rx="7" fill="#FEE2E2" />
                  <rect x="45" y="60" width="130" height="8" rx="4" fill="#E2E8F0" />
                  <rect x="45" y="60" width="90" height="8" rx="4" fill="#6366F1" />
                  <rect x="45" y="80" width="130" height="8" rx="4" fill="#E2E8F0" />
                  <rect x="45" y="80" width="62" height="8" rx="4" fill="#F59E0B" />
                </svg>
              </div>
              <div className={styles.timelineNode}>
                <span className={styles.timelineNumber}>02</span>
                <span className={styles.timelineDot} />
              </div>
              <div className={styles.timelineTextLeft}>
                <h3 className={styles.timelineTitle}>AI Career &amp; Skill Gap Analysis</h3>
                <p className={styles.timelineDesc}>
                  Compare your skills against real Indian-market roles, uncover missing competencies and priority gaps, and track your skill match improvement over time.
                </p>
              </div>
            </div>

            {/* Step 03 */}
            <div className={styles.timelineRow}>
              <div className={styles.timelineTextRight}>
                <h3 className={styles.timelineTitle}>Personalized Learning Roadmap</h3>
                <p className={styles.timelineDesc}>
                  Follow AI-sequenced milestones with verified free courses, hands-on projects, and time estimates. Completing milestones automatically levels up your profile skills.
                </p>
              </div>
              <div className={styles.timelineNode}>
                <span className={styles.timelineNumber}>03</span>
                <span className={styles.timelineDot} />
              </div>
              <div className={styles.timelineCard}>
                <svg viewBox="0 0 220 130" width="200" fill="none">
                  <rect x="25" y="15" width="170" height="100" rx="10" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="2" />
                  <circle cx="52" cy="42" r="9" fill="#10B981" />
                  <rect x="70" y="38" width="102" height="8" rx="4" fill="#334155" />
                  <circle cx="52" cy="68" r="9" fill="#6366F1" />
                  <rect x="70" y="64" width="88" height="8" rx="4" fill="#64748B" />
                  <circle cx="52" cy="94" r="9" fill="#E2E8F0" />
                  <rect x="70" y="90" width="96" height="8" rx="4" fill="#CBD5E1" />
                </svg>
              </div>
            </div>

            {/* Step 04 */}
            <div className={styles.timelineRow}>
              <div className={styles.timelineCard}>
                <svg viewBox="0 0 220 130" width="200" fill="none">
                  <rect x="25" y="15" width="170" height="100" rx="10" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="2" />
                  <circle cx="72" cy="65" r="28" fill="#EEF2FF" stroke="#6366F1" strokeWidth="5" />
                  <rect x="115" y="42" width="60" height="10" rx="5" fill="#6366F1" />
                  <rect x="115" y="60" width="48" height="8" rx="4" fill="#10B981" />
                  <rect x="115" y="76" width="56" height="8" rx="4" fill="#CBD5E1" />
                </svg>
              </div>
              <div className={styles.timelineNode}>
                <span className={styles.timelineNumber}>04</span>
                <span className={styles.timelineDot} />
              </div>
              <div className={styles.timelineTextLeft}>
                <h3 className={styles.timelineTitle}>Resume ATS &amp; Opportunities</h3>
                <p className={styles.timelineDesc}>
                  Audit your resume for ATS keyword alignment, transform weak bullets using Google&apos;s XYZ formula, and apply to matched jobs, internships, hackathons, and scholarships.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== FAQ SECTION ===== */}
      <section id="faq" className={styles.faqSection}>
        <div className="container">
          <div className={styles.faqGrid}>
            <div style={{ display: "flex", justifyContent: "center" }}>
              <svg viewBox="0 0 320 260" width="100%" style={{ maxWidth: "300px" }} fill="none" aria-label="FAQ Illustration">
                <circle cx="160" cy="135" r="105" fill="#F5F6FA" />
                <text x="128" y="165" fontSize="130" fontWeight="900" fill="#DDD6FE" fontFamily="sans-serif">?</text>
                <circle cx="88" cy="135" r="14" fill="#FDBA74" />
                <rect x="68" y="152" width="40" height="62" rx="14" fill="#4F46E5" />
                <circle cx="228" cy="142" r="14" fill="#FDBA74" />
                <rect x="208" y="158" width="40" height="56" rx="14" fill="#EC4899" />
              </svg>
            </div>

            <div>
              <h2 className={styles.sectionTitle} style={{ marginBottom: "20px" }}>Frequently Asked Questions</h2>
              <div className={styles.faqList}>
                {FAQS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.q} className={styles.faqItem}>
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                        className={styles.faqQuestion}
                        aria-expanded={isOpen}
                      >
                        <span className={styles.faqIcon}>{isOpen ? "−" : "+"}</span>
                        <span>{item.q}</span>
                      </button>
                      {isOpen && <p className={styles.faqAnswer}>{item.a}</p>}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== CONTACT / SCHEDULE SESSION SECTION ===== */}
      <section id="contact" className={styles.contactSection}>
        <div className="container">
          <div className={styles.sectionHeader} style={{ marginBottom: "36px" }}>
            <h2 className={styles.sectionTitle}>Contact &amp; Mentorship</h2>
            <p className={styles.sectionSubtitle}>
              Book a guided career review or pick a topic to get started with a Meridian Mentor.
            </p>
          </div>

          <form onSubmit={handleSchedule} className={styles.scheduleCard}>
            <div className={styles.scheduleTop}>
              <div>
                <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "#64748b", marginBottom: "6px" }}>
                  Select Focus Area
                </label>
                <select value={topic} onChange={(e) => setTopic(e.target.value)} className="input-field">
                  <option>Career Path &amp; Skill Gap Review</option>
                  <option>Resume ATS &amp; XYZ Optimization</option>
                  <option>Personalized Learning Roadmap</option>
                  <option>Internship &amp; Placement Prep</option>
                </select>
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "#64748b", marginBottom: "6px" }}>
                  Preferred Mode
                </label>
                <input type="text" readOnly value="1-on-1 Online Mentorship Session" className="input-field" />
              </div>
            </div>

            <div style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#18181b", marginBottom: "10px" }}>
              Preferred Date &amp; Time
            </div>

            <div className={styles.datePills}>
              {DATES.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDate(d)}
                  className={`${styles.datePill} ${selectedDate === d ? styles.datePillActive : ""}`}
                >
                  {d}
                </button>
              ))}
            </div>

            <div className={styles.timeGrid}>
              {TIMES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSelectedTime(t)}
                  className={`${styles.timePill} ${selectedTime === t ? styles.timePillActive : ""}`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
              {scheduledMsg ? (
                <span style={{ fontSize: "0.875rem", color: "var(--success-700)", fontWeight: 600 }}>
                  ✅ {scheduledMsg}
                </span>
              ) : (
                <span style={{ fontSize: "0.8125rem", color: "#64748b" }}>
                  Selected: <strong>{selectedDate}</strong> at <strong>{selectedTime}</strong>
                </span>
              )}
              <button type="submit" className="btn btn-primary">
                Schedule a Call
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* ===== ROLES / TEAM SECTION ===== */}
      <section id="roles" className={styles.rolesSection}>
        <div className="container">
          <div className={styles.sectionHeader} style={{ marginBottom: "40px" }}>
            <h2 className={styles.sectionTitle}>Built For Every Role</h2>
            <p className={styles.sectionSubtitle}>
              Dedicated portals tailored for Students, Mentors, and Platform Administrators.
            </p>
          </div>

          <div className={styles.rolesGrid}>
            <Link href="/login" className={styles.roleCard}>
              <div className={styles.roleAvatar} style={{ background: "#E0E7FF" }}>🎓</div>
              <div className={styles.roleInfo}>
                <h3>Student</h3>
                <p>Profile completeness, AI skill gaps, roadmaps, ATS scanner &amp; applications.</p>
              </div>
            </Link>

            <Link href="/login" className={styles.roleCard}>
              <div className={styles.roleAvatar} style={{ background: "#FCE7F3" }}>🧑‍🏫</div>
              <div className={styles.roleInfo}>
                <h3>Mentor</h3>
                <p>Review assigned students, inspect roadmaps &amp; send structured career guidance.</p>
              </div>
            </Link>

            <Link href="/login" className={styles.roleCard}>
              <div className={styles.roleAvatar} style={{ background: "#D1FAE5" }}>🛡️</div>
              <div className={styles.roleInfo}>
                <h3>Admin</h3>
                <p>Manage users, mentor assignments, career catalogs, courses &amp; opportunities.</p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* ===== NEWSLETTER SECTION ===== */}
      <section className={styles.newsletterSection}>
        <div className="container">
          <h2 className={styles.sectionTitle}>Subscribe To Our Newsletter</h2>
          <p className={styles.sectionSubtitle}>
            Get weekly tech role trends, curated internships, and resume tips.
          </p>

          <form onSubmit={handleNewsletter} className={styles.newsletterForm}>
            <input
              type="email"
              required
              placeholder="Email Address"
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              className={styles.newsletterInput}
            />
            <button type="submit" className="btn btn-primary btn-sm">
              Sign Up
            </button>
          </form>

          {newsletterMsg && (
            <p style={{ marginTop: "12px", fontSize: "0.875rem", color: "var(--success-700)", fontWeight: 600 }}>
              ✅ {newsletterMsg}
            </p>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}
