"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import styles from "../DashboardSidebar/DashboardSidebar.module.css";

const MENTOR_NAV_ITEMS = [
  {
    name: "Mentor Dashboard",
    href: "/mentor",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
      </svg>
    ),
  },
  {
    name: "Assigned Students",
    href: "/mentor/students",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
      </svg>
    ),
  },
  {
    name: "Feedback & Guidance",
    href: "/mentor/feedback",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
      </svg>
    ),
  },
];

export default function MentorSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Enforce mentor role on /mentor/* routes
  useEffect(() => {
    if (typeof window === "undefined") return;
    const token = localStorage.getItem("token");
    if (!token) {
      router.replace("/login?message=Please log in with your mentor account.");
      return;
    }
    try {
      const user = JSON.parse(localStorage.getItem("user") || "null");
      if (user?.role === "admin") {
        router.replace("/admin");
      } else if (user?.role !== "mentor") {
        router.replace("/dashboard");
      }
    } catch {
      router.replace("/login");
    }
  }, [router]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && mobileOpen) setMobileOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);

  const navContent = (
    <>
      <Link href="/mentor" className={styles.sidebarLogo} onClick={() => setMobileOpen(false)}>
        <div className={styles.logoIcon}>
          <svg width="22" height="22" viewBox="0 0 28 28" fill="none">
            <circle cx="14" cy="14" r="10.5" stroke="#6b46c1" strokeWidth="2.2" />
            <path d="M18.5 9.5L15.6 15.6L9.5 18.5L12.4 12.4L18.5 9.5Z" fill="#6b46c1" />
            <circle cx="14" cy="14" r="1.8" fill="#ffffff" />
            <circle cx="21.5" cy="6.5" r="2.2" fill="#d53f8c" />
          </svg>
        </div>
        <div className={styles.brandInfo}>
          <span className={styles.logoText}>Meridian</span>
          <span className={styles.badgePro}>Mentor Portal</span>
        </div>
      </Link>

      <div className={styles.navSectionLabel}>MENTORSHIP</div>

      <nav className={styles.sidebarNav} aria-label="Mentor Navigation">
        {MENTOR_NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/mentor" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`${styles.navItem} ${isActive ? styles.navItemActive : ""}`}
              onClick={() => setMobileOpen(false)}
            >
              <span className={styles.navIcon}>{item.icon}</span>
              <span className={styles.navLabel}>{item.name}</span>
              {isActive && <span className={styles.activePill} />}
            </Link>
          );
        })}
      </nav>

      <div className={styles.sidebarFooter}>
        <Link href="/" className={styles.homeLink}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
          </svg>
          <span>Back to Landing Page</span>
        </Link>
      </div>
    </>
  );

  return (
    <>
      <header className={styles.mobileTopBar}>
        <Link href="/mentor" className={styles.mobileBrand}>
          <div className={styles.mobileLogoIcon}>🧑‍🏫</div>
          <span className={styles.mobileBrandText}>Meridian Mentor</span>
        </Link>

        <button
          className={styles.mobileMenuButton}
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? "✕" : "☰"}
        </button>
      </header>

      <aside className={styles.desktopSidebar}>{navContent}</aside>

      {mobileOpen && (
        <div className={styles.backdrop} onClick={() => setMobileOpen(false)} aria-hidden="true" />
      )}
      <div
        className={`${styles.mobileDrawer} ${mobileOpen ? styles.drawerOpen : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Mentor Navigation Menu"
      >
        <div className={styles.drawerHeader}>
          <span className={styles.drawerTitle}>Mentor Menu</span>
          <button className={styles.closeDrawerBtn} onClick={() => setMobileOpen(false)} aria-label="Close menu">
            ✕
          </button>
        </div>
        <div className={styles.drawerBody}>{navContent}</div>
      </div>
    </>
  );
}
