"use client";
import { useState, useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./Navbar.module.css";
import { api } from "@/lib/api";

const subscribeAuth = (callback) => {
  window.addEventListener("storage", callback);
  window.addEventListener("meridian-auth-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("meridian-auth-change", callback);
  };
};

const getAuthSnapshot = () => {
  try {
    const token = localStorage.getItem("token");
    const rawUser = localStorage.getItem("user");
    return token && rawUser ? rawUser : null;
  } catch {
    return null;
  }
};

export default function Navbar() {
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const rawAuthUser = useSyncExternalStore(subscribeAuth, getAuthSnapshot, () => null);
  const authUser = rawAuthUser ? JSON.parse(rawAuthUser) : null;

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const dashboardHref =
    authUser?.role === "admin"
      ? "/admin"
      : authUser?.role === "mentor"
      ? "/mentor"
      : "/dashboard";

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {}
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.dispatchEvent(new Event("meridian-auth-change"));
    setMobileOpen(false);
    router.push("/");
  };

  return (
    <nav className={`${styles.navbar} ${scrolled ? styles.scrolled : ""}`}>
      <div className={styles.navContainer}>
        {/* Logo */}
        <Link href="/" className={styles.logo}>
          <div className={styles.logoIcon}>
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
              <circle cx="14" cy="14" r="10.5" stroke="#6b46c1" strokeWidth="2.2" />
              <path
                d="M18.5 9.5L15.6 15.6L9.5 18.5L12.4 12.4L18.5 9.5Z"
                fill="#6b46c1"
              />
              <circle cx="14" cy="14" r="1.8" fill="#ffffff" />
              <circle cx="21.5" cy="6.5" r="2.2" fill="#d53f8c" />
            </svg>
          </div>
          <span className={styles.logoText}>
            MERI<span className={styles.logoHighlight}>DIAN</span>
          </span>
        </Link>

        {/* Desktop Nav Links */}
        <div className={styles.navLinks}>
          <a href="#about" className={styles.navLink}>What It&apos;s About</a>
          <a href="#faq" className={styles.navLink}>FAQ</a>
          <a href="#contact" className={styles.navLink}>Contact</a>
          <a href="#roles" className={styles.navLink}>Roles</a>
        </div>

        {/* Auth Buttons */}
        <div className={styles.navActions}>
          {authUser ? (
            <>
              <button
                type="button"
                onClick={handleLogout}
                className={`btn btn-ghost ${styles.loginBtn}`}
              >
                Logout
              </button>
              <Link href={dashboardHref} className={`btn btn-primary ${styles.signupBtn}`}>
                Dashboard
              </Link>
            </>
          ) : (
            <>
              <Link href="/signup" className={`btn btn-ghost ${styles.loginBtn}`}>
                Sign Up
              </Link>
              <Link href="/login" className={`btn btn-primary ${styles.signupBtn}`}>
                Login
              </Link>
            </>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          className={`${styles.mobileToggle} ${mobileOpen ? styles.open : ""}`}
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>
      </div>

      {/* Mobile Menu */}
      <div className={`${styles.mobileMenu} ${mobileOpen ? styles.mobileMenuOpen : ""}`}>
        <a href="#about" className={styles.mobileLink} onClick={() => setMobileOpen(false)}>What It&apos;s About</a>
        <a href="#faq" className={styles.mobileLink} onClick={() => setMobileOpen(false)}>FAQ</a>
        <a href="#contact" className={styles.mobileLink} onClick={() => setMobileOpen(false)}>Contact</a>
        <a href="#roles" className={styles.mobileLink} onClick={() => setMobileOpen(false)}>Roles</a>
        <div className={styles.mobileDivider}></div>
        {authUser ? (
          <>
            <button
              type="button"
              onClick={handleLogout}
              className={styles.mobileLink}
              style={{ background: "none", border: "none", textAlign: "left", cursor: "pointer" }}
            >
              Logout
            </button>
            <Link href={dashboardHref} className={`btn btn-primary ${styles.mobileCta}`} onClick={() => setMobileOpen(false)}>
              Dashboard
            </Link>
          </>
        ) : (
          <>
            <Link href="/signup" className={styles.mobileLink} onClick={() => setMobileOpen(false)}>Sign Up</Link>
            <Link href="/login" className={`btn btn-primary ${styles.mobileCta}`} onClick={() => setMobileOpen(false)}>
              Login
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
