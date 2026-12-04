"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import styles from "./UserProfileMenu.module.css";
import { api } from "@/lib/api";

export default function UserProfileMenu({ user, fallbackName = "User" }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const fullName = user?.firstName
    ? `${user.firstName} ${user.lastName || ""}`.trim()
    : fallbackName;
  const initials = user?.firstName
    ? `${user.firstName[0]}${user?.lastName ? user.lastName[0] : ""}`.toUpperCase()
    : fallbackName.slice(0, 2).toUpperCase();

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {}
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.dispatchEvent(new Event("meridian-auth-change"));
    }
    setOpen(false);
    router.push("/login?message=You have been logged out successfully.");
  };

  return (
    <div className={styles.wrap} ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={styles.trigger}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <span className={styles.avatar}>{initials}</span>
        <span className={styles.name}>{fullName}</span>
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`${styles.chevron} ${open ? styles.chevronOpen : ""}`}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open && (
        <div className={styles.dropdown} role="menu">
          <div className={styles.header}>
            <div className={styles.fullName}>{fullName}</div>
            <div className={styles.role}>{user?.role || "student"}</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className={styles.logoutBtn}
            role="menuitem"
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Logout
          </button>
        </div>
      )}
    </div>
  );
}
