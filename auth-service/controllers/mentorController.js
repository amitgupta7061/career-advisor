const { getDb } = require("../config/db");

let mentorSchemaEnsured = false;

async function ensureMentorSchema(sql) {
  if (mentorSchemaEnsured) return;
  await sql`
    CREATE TABLE IF NOT EXISTS mentor_assignments (
      id          SERIAL PRIMARY KEY,
      student_id  INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      mentor_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS mentor_feedback (
      id                   SERIAL PRIMARY KEY,
      mentor_id            INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      student_id           INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category             VARCHAR(50) DEFAULT 'general',
      recommended_role     VARCHAR(200),
      recommended_resource TEXT,
      message              TEXT NOT NULL,
      created_at           TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;
  mentorSchemaEnsured = true;
}

function requireMentor(req, res, next) {
  if (!req.user || req.user.role !== "mentor") {
    return res.status(403).json({
      success: false,
      message: "Mentor access required.",
    });
  }
  next();
}

/**
 * GET /api/auth/mentor/overview
 */
async function getMentorOverview(req, res) {
  try {
    const sql = getDb();
    await ensureMentorSchema(sql);
    const mentorId = req.user.id;

    const students = await sql`
      SELECT
        u.id,
        u.first_name,
        u.last_name,
        u.email,
        COALESCE(sp.profile_completeness, 0) AS profile_completeness,
        ma.assigned_at
      FROM mentor_assignments ma
      JOIN users u ON ma.student_id = u.id
      LEFT JOIN student_profiles sp ON sp.user_id = u.id
      WHERE ma.mentor_id = ${mentorId}
      ORDER BY ma.assigned_at DESC
    `;

    const [feedbackStats] = await sql`
      SELECT COUNT(*)::int AS total_feedback
      FROM mentor_feedback
      WHERE mentor_id = ${mentorId}
    `;

    const recentFeedback = await sql`
      SELECT mf.*, u.first_name || ' ' || u.last_name AS student_name
      FROM mentor_feedback mf
      JOIN users u ON mf.student_id = u.id
      WHERE mf.mentor_id = ${mentorId}
      ORDER BY mf.created_at DESC
      LIMIT 5
    `;

    const avgCompleteness =
      students.length > 0
        ? Math.round(students.reduce((sum, s) => sum + Number(s.profile_completeness || 0), 0) / students.length)
        : 0;

    res.json({
      success: true,
      data: {
        assignedStudentsCount: students.length,
        avgProfileCompleteness: avgCompleteness,
        totalFeedbackSent: feedbackStats?.total_feedback || 0,
        students: students.slice(0, 5),
        recentFeedback,
      },
    });
  } catch (error) {
    console.error("Mentor overview error:", error);
    res.status(500).json({ success: false, message: "Failed to load mentor overview." });
  }
}

/**
 * GET /api/auth/mentor/students
 */
async function getAssignedStudents(req, res) {
  try {
    const sql = getDb();
    await ensureMentorSchema(sql);
    const mentorId = req.user.id;

    const students = await sql`
      SELECT
        u.id,
        u.first_name,
        u.last_name,
        u.email,
        sp.id AS profile_id,
        sp.city,
        sp.bio,
        COALESCE(sp.profile_completeness, 0) AS profile_completeness,
        ma.assigned_at,
        (SELECT COUNT(*)::int FROM student_skills ss WHERE ss.student_profile_id = sp.id) AS skills_count,
        (SELECT COUNT(*)::int FROM student_projects spr WHERE spr.student_profile_id = sp.id) AS projects_count,
        (SELECT COUNT(*)::int FROM learning_roadmaps lr WHERE lr.user_id = u.id) AS roadmaps_count,
        (SELECT ats_score FROM resume_analyses ra WHERE ra.user_id = u.id ORDER BY ra.created_at DESC LIMIT 1) AS latest_ats_score
      FROM mentor_assignments ma
      JOIN users u ON ma.student_id = u.id
      LEFT JOIN student_profiles sp ON sp.user_id = u.id
      WHERE ma.mentor_id = ${mentorId}
      ORDER BY ma.assigned_at DESC
    `;

    res.json({ success: true, count: students.length, data: students });
  } catch (error) {
    console.error("Get assigned students error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch assigned students." });
  }
}

/**
 * GET /api/auth/mentor/students/:studentId
 */
async function getAssignedStudentDetail(req, res) {
  try {
    const sql = getDb();
    await ensureMentorSchema(sql);
    const mentorId = req.user.id;
    const studentId = Number(req.params.studentId);

    if (!Number.isInteger(studentId) || studentId <= 0) {
      return res.status(400).json({ success: false, message: "Invalid student ID." });
    }

    const [assignment] = await sql`
      SELECT id FROM mentor_assignments
      WHERE mentor_id = ${mentorId} AND student_id = ${studentId}
    `;
    if (!assignment) {
      return res.status(403).json({
        success: false,
        message: "This student is not assigned to you.",
      });
    }

    const [student] = await sql`
      SELECT id, first_name, last_name, email, created_at FROM users WHERE id = ${studentId}
    `;
    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found." });
    }

    const [profile] = await sql`
      SELECT * FROM student_profiles WHERE user_id = ${studentId}
    `;

    const profileId = profile?.id || null;

    const safeQuery = async (fn, fallback = []) => {
      try {
        return await fn();
      } catch {
        return fallback;
      }
    };

    const [academics, skills, projects, experiences, certifications, skillGaps, roadmaps, resumeHistory, feedbackHistory] =
      await Promise.all([
        profileId ? safeQuery(() => sql`SELECT * FROM student_academics WHERE student_profile_id = ${profileId}`) : [],
        profileId ? safeQuery(() => sql`SELECT * FROM student_skills WHERE student_profile_id = ${profileId} ORDER BY skill_name`) : [],
        profileId ? safeQuery(() => sql`SELECT * FROM student_projects WHERE student_profile_id = ${profileId}`) : [],
        profileId ? safeQuery(() => sql`SELECT * FROM student_experiences WHERE student_profile_id = ${profileId}`) : [],
        profileId ? safeQuery(() => sql`SELECT * FROM student_certifications WHERE student_profile_id = ${profileId}`) : [],
        safeQuery(() => sql`SELECT skill_name, priority, status FROM skill_gaps WHERE user_id = ${studentId} ORDER BY created_at DESC LIMIT 12`),
        safeQuery(() => sql`SELECT id, title, target_role, status, progress_percentage, created_at FROM learning_roadmaps WHERE user_id = ${studentId} ORDER BY created_at DESC`),
        safeQuery(() => sql`SELECT id, target_role, ats_score, created_at FROM resume_analyses WHERE user_id = ${studentId} ORDER BY created_at DESC LIMIT 5`),
        safeQuery(() => sql`SELECT * FROM mentor_feedback WHERE mentor_id = ${mentorId} AND student_id = ${studentId} ORDER BY created_at DESC`),
      ]);

    res.json({
      success: true,
      data: {
        student,
        profile: profile || {},
        academics,
        skills,
        projects,
        experiences,
        certifications,
        skillGaps,
        roadmaps,
        resumeHistory,
        feedbackHistory,
      },
    });
  } catch (error) {
    console.error("Get assigned student detail error:", error);
    res.status(500).json({ success: false, message: "Failed to load student details." });
  }
}

/**
 * POST /api/auth/mentor/feedback
 */
async function sendFeedback(req, res) {
  try {
    const sql = getDb();
    await ensureMentorSchema(sql);
    const mentorId = req.user.id;
    const studentId = Number(req.body.studentId);
    const { category = "general", recommendedRole = "", recommendedResource = "", message } = req.body;

    if (!Number.isInteger(studentId) || studentId <= 0 || !message || !message.trim()) {
      return res.status(400).json({ success: false, message: "studentId and feedback message are required." });
    }

    const [assignment] = await sql`
      SELECT id FROM mentor_assignments
      WHERE mentor_id = ${mentorId} AND student_id = ${studentId}
    `;
    if (!assignment) {
      return res.status(403).json({ success: false, message: "You can only send feedback to your assigned students." });
    }

    const [saved] = await sql`
      INSERT INTO mentor_feedback (
        mentor_id, student_id, category, recommended_role, recommended_resource, message
      ) VALUES (
        ${mentorId},
        ${studentId},
        ${category},
        ${recommendedRole ? recommendedRole.trim() : null},
        ${recommendedResource ? recommendedResource.trim() : null},
        ${message.trim()}
      )
      RETURNING *
    `;

    res.status(201).json({ success: true, message: "Feedback sent to student.", data: saved });
  } catch (error) {
    console.error("Send mentor feedback error:", error);
    res.status(500).json({ success: false, message: "Failed to send feedback." });
  }
}

/**
 * GET /api/auth/mentor/feedback
 */
async function listFeedback(req, res) {
  try {
    const sql = getDb();
    await ensureMentorSchema(sql);
    const mentorId = req.user.id;

    const feedback = await sql`
      SELECT mf.*, u.first_name || ' ' || u.last_name AS student_name, u.email AS student_email
      FROM mentor_feedback mf
      JOIN users u ON mf.student_id = u.id
      WHERE mf.mentor_id = ${mentorId}
      ORDER BY mf.created_at DESC
    `;

    res.json({ success: true, count: feedback.length, data: feedback });
  } catch (error) {
    console.error("List mentor feedback error:", error);
    res.status(500).json({ success: false, message: "Failed to load feedback history." });
  }
}

module.exports = {
  requireMentor,
  getMentorOverview,
  getAssignedStudents,
  getAssignedStudentDetail,
  sendFeedback,
  listFeedback,
};
