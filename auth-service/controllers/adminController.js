const { getDb } = require("../config/db");

let schemaEnsured = false;

async function ensureAdminSchema(sql) {
  if (schemaEnsured) return;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE`;
  await sql`
    CREATE TABLE IF NOT EXISTS mentor_assignments (
      id         SERIAL PRIMARY KEY,
      student_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      mentor_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;
  schemaEnsured = true;
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access required.",
    });
  }
  next();
}

/**
 * GET /api/auth/admin/users
 * Lists all students and mentors with active status and assigned mentor info
 */
async function listUsers(req, res) {
  try {
    const sql = getDb();
    await ensureAdminSchema(sql);

    const users = await sql`
      SELECT
        u.id,
        u.first_name,
        u.last_name,
        u.email,
        u.role,
        COALESCE(u.is_active, true) AS is_active,
        u.created_at,
        ma.mentor_id AS assigned_mentor_id,
        m.first_name || ' ' || m.last_name AS assigned_mentor_name
      FROM users u
      LEFT JOIN mentor_assignments ma ON u.id = ma.student_id
      LEFT JOIN users m ON ma.mentor_id = m.id
      WHERE u.role IN ('student', 'mentor')
      ORDER BY u.created_at DESC
    `;

    res.json({ success: true, count: users.length, data: users });
  } catch (error) {
    console.error("Admin listUsers error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch platform users." });
  }
}

/**
 * PATCH /api/auth/admin/users/:id
 * Activate/deactivate account or change role (student <-> mentor)
 */
async function updateUserStatusOrRole(req, res) {
  try {
    const sql = getDb();
    await ensureAdminSchema(sql);

    const userId = Number(req.params.id);
    const { isActive, role } = req.body;

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ success: false, message: "Invalid user ID." });
    }

    if (role !== undefined && !["student", "mentor"].includes(role)) {
      return res.status(400).json({ success: false, message: "Role must be student or mentor." });
    }

    const [updated] = await sql`
      UPDATE users
      SET is_active = COALESCE(${isActive !== undefined ? Boolean(isActive) : null}, is_active),
          role = COALESCE(${role || null}, role),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ${userId} AND role != 'admin'
      RETURNING id, first_name, last_name, email, role, COALESCE(is_active, true) AS is_active
    `;

    if (!updated) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    res.json({ success: true, message: "User updated successfully.", data: updated });
  } catch (error) {
    console.error("Admin updateUser error:", error);
    res.status(500).json({ success: false, message: "Failed to update user." });
  }
}

/**
 * POST /api/auth/admin/mentor-assignments
 * Assigns a mentor to a student (or unassigns if mentorId is null)
 */
async function assignMentor(req, res) {
  try {
    const sql = getDb();
    await ensureAdminSchema(sql);

    const studentId = Number(req.body.studentId);
    const mentorId = req.body.mentorId ? Number(req.body.mentorId) : null;

    if (!Number.isInteger(studentId) || studentId <= 0) {
      return res.status(400).json({ success: false, message: "Valid studentId is required." });
    }

    if (!mentorId) {
      await sql`DELETE FROM mentor_assignments WHERE student_id = ${studentId}`;
      return res.json({ success: true, message: "Mentor unassigned from student." });
    }

    const [mentor] = await sql`SELECT id, role FROM users WHERE id = ${mentorId} AND role = 'mentor'`;
    if (!mentor) {
      return res.status(404).json({ success: false, message: "Target mentor not found." });
    }

    await sql`
      INSERT INTO mentor_assignments (student_id, mentor_id)
      VALUES (${studentId}, ${mentorId})
      ON CONFLICT (student_id)
      DO UPDATE SET mentor_id = EXCLUDED.mentor_id, assigned_at = CURRENT_TIMESTAMP
    `;

    res.json({ success: true, message: "Mentor assigned successfully." });
  } catch (error) {
    console.error("Admin assignMentor error:", error);
    res.status(500).json({ success: false, message: "Failed to assign mentor." });
  }
}

/**
 * GET /api/auth/admin/analytics
 * Platform-wide analytics & engagement summary across shared Neon tables
 */
async function getPlatformAnalytics(req, res) {
  try {
    const sql = getDb();
    await ensureAdminSchema(sql);

    const safeCount = async (queryFn, fallback = 0) => {
      try {
        const rows = await queryFn();
        return rows;
      } catch {
        return fallback;
      }
    };

    const [
      userCounts,
      profileStats,
      rolesCount,
      oppsCount,
      appsCount,
      coursesCount,
      roadmapsCount,
      resumeStats,
      recentUsers,
      recentApps,
    ] = await Promise.all([
      safeCount(() => sql`
        SELECT
          COUNT(*) FILTER (WHERE role = 'student')::int AS students,
          COUNT(*) FILTER (WHERE role = 'mentor')::int AS mentors,
          COUNT(*) FILTER (WHERE COALESCE(is_active, true) = true AND role != 'admin')::int AS active_users
        FROM users
      `, [{ students: 0, mentors: 0, active_users: 0 }]),
      safeCount(() => sql`
        SELECT COALESCE(ROUND(AVG(profile_completeness)), 0)::int AS avg_completeness
        FROM student_profiles
      `, [{ avg_completeness: 0 }]),
      safeCount(() => sql`SELECT COUNT(*)::int AS total FROM career_roles`, [{ total: 0 }]),
      safeCount(() => sql`SELECT COUNT(*)::int AS total FROM opportunities`, [{ total: 0 }]),
      safeCount(() => sql`SELECT COUNT(*)::int AS total FROM opportunity_applications`, [{ total: 0 }]),
      safeCount(() => sql`SELECT COUNT(*)::int AS total FROM courses`, [{ total: 0 }]),
      safeCount(() => sql`SELECT COUNT(*)::int AS total FROM learning_roadmaps`, [{ total: 0 }]),
      safeCount(() => sql`
        SELECT COUNT(*)::int AS total_scans, COALESCE(ROUND(AVG(ats_score)), 0)::int AS avg_ats
        FROM resume_analyses
      `, [{ total_scans: 0, avg_ats: 0 }]),
      safeCount(() => sql`
        SELECT id, first_name, last_name, email, role, created_at
        FROM users WHERE role != 'admin'
        ORDER BY created_at DESC LIMIT 5
      `, []),
      safeCount(() => sql`
        SELECT oa.id, oa.status, oa.applied_at, o.title AS opportunity_title, o.company, u.first_name || ' ' || u.last_name AS student_name
        FROM opportunity_applications oa
        JOIN opportunities o ON oa.opportunity_id = o.id
        JOIN users u ON oa.user_id = u.id
        ORDER BY oa.applied_at DESC LIMIT 5
      `, []),
    ]);

    res.json({
      success: true,
      data: {
        users: userCounts[0] || { students: 0, mentors: 0, active_users: 0 },
        avgProfileCompleteness: profileStats[0]?.avg_completeness || 0,
        careerRolesCount: rolesCount[0]?.total || 0,
        opportunitiesCount: oppsCount[0]?.total || 0,
        applicationsCount: appsCount[0]?.total || 0,
        coursesCount: coursesCount[0]?.total || 0,
        roadmapsCount: roadmapsCount[0]?.total || 0,
        resumeScansCount: resumeStats[0]?.total_scans || 0,
        avgAtsScore: resumeStats[0]?.avg_ats || 0,
        recentUsers,
        recentApplications: recentApps,
      },
    });
  } catch (error) {
    console.error("Admin analytics error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch platform analytics." });
  }
}

module.exports = {
  requireAdmin,
  listUsers,
  updateUserStatusOrRole,
  assignMentor,
  getPlatformAnalytics,
};
