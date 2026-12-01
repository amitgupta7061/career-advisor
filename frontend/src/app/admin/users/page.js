"use client";
import { useEffect, useState } from "react";
import styles from "../../dashboard/dashboard.module.css";
import AdminSidebar from "@/components/AdminSidebar/AdminSidebar";
import { api } from "@/lib/api";

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refreshUsers = async () => {
    try {
      const res = await api.adminGetUsers();
      if (res.success) setUsers(res.data || []);
    } catch (err) {
      setError(err.message || "Failed to load users.");
    }
  };

  useEffect(() => {
    let active = true;
    async function fetchInitial() {
      try {
        const res = await api.adminGetUsers();
        if (active && res.success) setUsers(res.data || []);
      } catch (err) {
        if (active) setError(err.message || "Failed to load users.");
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchInitial();
    return () => { active = false; };
  }, []);

  async function toggleActive(user) {
    setError("");
    setNotice("");
    try {
      const res = await api.adminUpdateUser(user.id, { isActive: !user.is_active });
      if (res.success) {
        setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, is_active: res.data.is_active } : u)));
        setNotice(`${user.first_name} ${user.last_name} is now ${res.data.is_active ? "Active" : "Deactivated"}.`);
      }
    } catch (err) {
      setError(err.message || "Could not update user status.");
    }
  }

  async function changeRole(user, newRole) {
    setError("");
    setNotice("");
    try {
      const res = await api.adminUpdateUser(user.id, { role: newRole });
      if (res.success) {
        setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, role: res.data.role } : u)));
        setNotice(`Updated ${user.first_name}'s role to ${newRole}.`);
      }
    } catch (err) {
      setError(err.message || "Could not update user role.");
    }
  }

  async function handleAssignMentor(studentId, mentorId) {
    setError("");
    setNotice("");
    try {
      const res = await api.adminAssignMentor({
        studentId,
        mentorId: mentorId ? Number(mentorId) : null,
      });
      if (res.success) {
        setNotice(res.message);
        refreshUsers();
      }
    } catch (err) {
      setError(err.message || "Could not assign mentor.");
    }
  }

  const mentors = users.filter((u) => u.role === "mentor" && u.is_active);
  const filtered = users.filter((u) => {
    const matchRole = roleFilter === "all" || u.role === roleFilter;
    const q = search.toLowerCase();
    const matchSearch =
      `${u.first_name} ${u.last_name}`.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q);
    return matchRole && matchSearch;
  });

  return (
    <div className={styles.dashboard}>
      <AdminSidebar />

      <main className={styles.mainContent}>
        <header className={styles.topBar}>
          <div className={styles.pageHeader}>
            <h1 className={styles.pageTitle}>Users & Mentor Management 👥</h1>
            <p className={styles.pageSubtitle}>
              Manage student and mentor accounts, activate/deactivate access, and assign mentors to students
            </p>
          </div>
        </header>

        {notice && (
          <div style={{ padding: "12px 16px", borderRadius: "var(--radius-md)", background: "var(--success-50)", border: "1px solid var(--success-200)", color: "var(--success-700)", marginBottom: "18px", fontSize: "0.875rem", fontWeight: 500 }}>
            ✅ {notice}
          </div>
        )}
        {error && (
          <div style={{ padding: "12px 16px", borderRadius: "var(--radius-md)", background: "var(--danger-50)", border: "1px solid var(--danger-200)", color: "var(--danger-600)", marginBottom: "18px", fontSize: "0.875rem" }}>
            ⚠️ {error}
          </div>
        )}

        <div className={styles.filterBar}>
          <input
            type="text"
            placeholder="Search by name or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field"
            style={{ flex: 1, minWidth: "240px", maxWidth: "400px" }}
          />
          <div className={styles.pillsScroll}>
            {["all", "student", "mentor"].map((r) => (
              <button
                key={r}
                onClick={() => setRoleFilter(r)}
                className={`btn btn-sm ${roleFilter === r ? "btn-primary" : "btn-outline"}`}
                style={{ borderRadius: "var(--radius-full)", textTransform: "capitalize" }}
              >
                {r === "all" ? `All (${users.length})` : `${r}s`}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {loading ? (
            <div className="card" style={{ padding: "32px", textAlign: "center" }}>
              <p style={{ color: "var(--text-secondary)" }}>Loading users…</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="card" style={{ padding: "32px", textAlign: "center" }}>
              <p style={{ color: "var(--text-secondary)" }}>No users match your filter.</p>
            </div>
          ) : (
            filtered.map((u) => (
              <div
                key={u.id}
                className="card"
                style={{
                  padding: "18px 22px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "14px",
                  opacity: u.is_active ? 1 : 0.7,
                }}
              >
                <div style={{ minWidth: "220px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "var(--text-primary)" }}>
                      {u.first_name} {u.last_name}
                    </h3>
                    <span className={`badge ${u.role === "mentor" ? "badge-warning" : "badge-primary"}`}>
                      {u.role}
                    </span>
                    <span className={`badge ${u.is_active ? "badge-success" : "badge-danger"}`}>
                      {u.is_active ? "Active" : "Deactivated"}
                    </span>
                  </div>
                  <p style={{ margin: "4px 0 0 0", fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                    {u.email} · Joined {new Date(u.created_at).toLocaleDateString()}
                  </p>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                  {u.role === "student" && (
                    <select
                      value={u.assigned_mentor_id || ""}
                      onChange={(e) => handleAssignMentor(u.id, e.target.value)}
                      className="input-field"
                      style={{ width: "auto", minWidth: "190px", padding: "6px 10px", fontSize: "0.8125rem" }}
                      aria-label={`Assign mentor for ${u.first_name}`}
                    >
                      <option value="">No Mentor Assigned</option>
                      {mentors.map((m) => (
                        <option key={m.id} value={m.id}>
                          Mentor: {m.first_name} {m.last_name}
                        </option>
                      ))}
                    </select>
                  )}

                  <select
                    value={u.role}
                    onChange={(e) => changeRole(u, e.target.value)}
                    className="input-field"
                    style={{ width: "auto", padding: "6px 10px", fontSize: "0.8125rem" }}
                    aria-label={`Role for ${u.first_name}`}
                  >
                    <option value="student">Student</option>
                    <option value="mentor">Mentor</option>
                  </select>

                  <button
                    onClick={() => toggleActive(u)}
                    className={`btn btn-sm ${u.is_active ? "btn-danger" : "btn-secondary"}`}
                  >
                    {u.is_active ? "Deactivate" : "Activate"}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
