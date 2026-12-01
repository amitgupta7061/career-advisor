"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "../auth.module.css";
import { api } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice] = useState(() =>
    typeof window === "undefined"
      ? ""
      : new URLSearchParams(window.location.search).get("message") || ""
  );

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError("");
  };

  const performLogin = async (email, password) => {
    setError("");
    setLoading(true);
    try {
      const res = await api.login({ email, password });
      if (res.success && res.data?.accessToken) {
        localStorage.setItem("token", res.data.accessToken);
        localStorage.setItem("user", JSON.stringify(res.data.user));
        const role = res.data.user?.role;
        router.push(
          role === "admin" ? "/admin" : role === "mentor" ? "/mentor" : "/dashboard"
        );
      } else {
        setError(
          res.message ||
            "Invalid credentials. Please register first if you don't have an account."
        );
      }
    } catch (err) {
      console.error("Login failed:", err);
      setError(
        err.message ||
          "Invalid email or password. Please check your credentials or create a new account."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await performLogin(formData.email, formData.password);
  };

  const handleQuickLogin = async (email, password) => {
    setFormData({ email, password });
    await performLogin(email, password);
  };

  return (
    <div className={styles.authPage}>
      {/* Left - Form */}
      <div className={styles.authFormPanel}>
        <Link href="/" className={styles.authLogo}>
          <div className={styles.authLogoIcon}>
            <svg width="20" height="20" viewBox="0 0 28 28" fill="none">
              <path d="M14 4L25 10L14 16L3 10L14 4Z" fill="#6b46c1" />
              <path
                d="M3 15L14 21L25 15"
                stroke="#6b46c1"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M3 19.5L14 25.5L25 19.5"
                stroke="#9f7aea"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <span className={styles.authLogoText}>
            PATH<span className={styles.authLogoHighlight}>FINDER</span>
          </span>
        </Link>

        <div className={styles.authHeader}>
          <h1 className={styles.authTitle}>Welcome Back</h1>
          <p className={styles.authSubtitle}>
            Don&apos;t have an account?{" "}
            <Link href="/signup">Create one free</Link>
          </p>
        </div>

        {notice && <div className={styles.noticeBanner}>{notice}</div>}

        {error && (
          <div className={styles.errorBanner}>
            <span>{error}</span>
          </div>
        )}

        <form className={styles.authForm} onSubmit={handleSubmit}>
          <div className={styles.inputGroup}>
            <label className={styles.inputLabel} htmlFor="email">
              Email Address
            </label>
            <div className={styles.inputWrapper}>
              <span className={styles.inputIcon}>
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
              </span>
              <input
                id="email"
                name="email"
                type="email"
                className={styles.inputField}
                placeholder="you@example.com"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className={styles.inputGroup}>
            <label className={styles.inputLabel} htmlFor="password">
              Password
            </label>
            <div className={styles.inputWrapper}>
              <span className={styles.inputIcon}>
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="11" width="18" height="11" rx="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </span>
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                className={styles.inputField}
                placeholder="Enter your password"
                value={formData.password}
                onChange={handleChange}
                required
              />
              <button
                type="button"
                className={styles.passwordToggle}
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? (
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          <div className={styles.formOptions}>
            <label className={styles.checkboxLabel}>
              <input type="checkbox" className={styles.checkbox} />
              Remember me
            </label>
            <Link href="#" className={styles.forgotLink}>
              Forgot Password?
            </Link>
          </div>

          <button type="submit" className={styles.submitBtn} disabled={loading}>
            {loading ? "Signing In..." : "Sign In"}
          </button>

          {process.env.NODE_ENV === "development" && (
            <div className={styles.devQuickBox}>
              <div className={styles.devQuickLabel}>Dev Quick Login</div>
              <div className={styles.devQuickGrid}>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleQuickLogin("student@gmail.com", "12345678")}
                  className={styles.devQuickBtn}
                >
                  Student
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleQuickLogin("mentor@gmail.com", "12345678")}
                  className={styles.devQuickBtn}
                >
                  Mentor
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    handleQuickLogin("admin@pathfinder.ai", "Admin@123456")
                  }
                  className={styles.devQuickBtn}
                >
                  Admin
                </button>
              </div>
            </div>
          )}

          <div className={styles.divider}>
            <span className={styles.dividerLine}></span>
            <span className={styles.dividerText}>or continue with</span>
            <span className={styles.dividerLine}></span>
          </div>

          <div className={styles.socialButtons}>
            <button type="button" className={styles.socialBtn}>
              <span className={styles.socialIcon}>
                <svg width="18" height="18" viewBox="0 0 24 24">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                </svg>
              </span>
              Google
            </button>
            <button type="button" className={styles.socialBtn}>
              <span className={styles.socialIcon}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="#1e202c">
                  <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                </svg>
              </span>
              GitHub
            </button>
          </div>
        </form>
      </div>

      {/* Right - Papers-style Visual */}
      <div className={styles.authVisualPanel}>
        <div className={styles.visualPattern}></div>
        <div className={styles.visualContent}>
          <div className={styles.visualCard}>
            <svg
              viewBox="0 0 360 220"
              fill="none"
              style={{ width: "100%", height: "auto" }}
            >
              <circle cx="180" cy="110" r="90" fill="#f5f3ff" />
              <rect
                x="72"
                y="36"
                width="216"
                height="136"
                rx="14"
                fill="#ffffff"
                stroke="#e2e8f0"
                strokeWidth="2"
              />
              <rect x="94" y="56" width="84" height="10" rx="5" fill="#6b46c1" />
              <rect x="94" y="76" width="142" height="7" rx="3.5" fill="#e2e8f0" />
              <rect x="94" y="90" width="118" height="7" rx="3.5" fill="#e2e8f0" />
              {/* Progress Bar */}
              <rect x="94" y="114" width="172" height="10" rx="5" fill="#f1f5f9" />
              <rect x="94" y="114" width="128" height="10" rx="5" fill="#6b46c1" />
              {/* Badges */}
              <rect x="94" y="138" width="56" height="18" rx="9" fill="#f5f3ff" />
              <rect x="158" y="138" width="68" height="18" rx="9" fill="#fdf2f8" />
              {/* Accent floating dot */}
              <circle cx="272" cy="52" r="14" fill="#d53f8c" />
              <path
                d="M267 52L270.5 55.5L277.5 48.5"
                stroke="#ffffff"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Bottom character silhouette */}
              <circle cx="88" cy="184" r="14" fill="#1e202c" />
              <path
                d="M66 212C66 200 76 194 88 194C100 194 110 200 110 212"
                fill="#6b46c1"
              />
              <circle cx="272" cy="184" r="14" fill="#6b46c1" />
              <path
                d="M250 212C250 200 260 194 272 194C284 194 294 200 294 212"
                fill="#1e202c"
              />
            </svg>
          </div>
          <h2 className={styles.visualTitle}>Your Career Journey Continues</h2>
          <p className={styles.visualDesc}>
            Pick up right where you left off. Your personalized roadmap, skill
            insights, and opportunities are ready.
          </p>
          <div className={styles.visualStats}>
            <div className={styles.visualStat}>
              <span className={styles.visualStatNumber}>50K+</span>
              <span className={styles.visualStatLabel}>Active Users</span>
            </div>
            <div className={styles.visualStat}>
              <span className={styles.visualStatNumber}>200+</span>
              <span className={styles.visualStatLabel}>Career Paths</span>
            </div>
            <div className={styles.visualStat}>
              <span className={styles.visualStatNumber}>10K+</span>
              <span className={styles.visualStatLabel}>Opportunities</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
