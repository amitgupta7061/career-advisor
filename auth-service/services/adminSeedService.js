const bcrypt = require("bcryptjs");
const { getDb } = require("../config/db");

/**
 * Ensures the admin user configured via ADMIN_EMAIL and ADMIN_PASSWORD
 * in .env exists in the users table with role = 'admin'.
 */
async function ensureAdminUser() {
  const email = process.env.ADMIN_EMAIL?.trim();
  const password = process.env.ADMIN_PASSWORD?.trim();

  if (!email || !password) {
    return;
  }

  try {
    const sql = getDb();
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const [existing] = await sql`
      SELECT id, role FROM users WHERE LOWER(email) = LOWER(${email})
    `;

    if (existing) {
      await sql`
        UPDATE users
        SET password_hash = ${passwordHash},
            role = 'admin',
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ${existing.id}
      `;
    } else {
      await sql`
        INSERT INTO users (first_name, last_name, email, password_hash, role)
        VALUES ('Platform', 'Admin', ${email}, ${passwordHash}, 'admin')
      `;
    }
    console.log(`✅ Admin account synced (${email})`);

    // In development, also ensure quick-login student & mentor accounts exist
    if (process.env.NODE_ENV !== "production") {
      const devSalt = await bcrypt.genSalt(10);
      const devHash = await bcrypt.hash("12345678", devSalt);

      const devAccounts = [
        { firstName: "Demo", lastName: "Student", email: "student@gmail.com", role: "student" },
        { firstName: "Demo", lastName: "Mentor", email: "mentor@gmail.com", role: "mentor" },
      ];

      const ids = {};
      for (const acc of devAccounts) {
        const [found] = await sql`SELECT id FROM users WHERE LOWER(email) = LOWER(${acc.email})`;
        if (found) {
          await sql`
            UPDATE users
            SET password_hash = ${devHash}, role = ${acc.role}, updated_at = CURRENT_TIMESTAMP
            WHERE id = ${found.id}
          `;
          ids[acc.role] = found.id;
        } else {
          const [created] = await sql`
            INSERT INTO users (first_name, last_name, email, password_hash, role)
            VALUES (${acc.firstName}, ${acc.lastName}, ${acc.email}, ${devHash}, ${acc.role})
            RETURNING id
          `;
          ids[acc.role] = created.id;
        }
      }

      if (ids.student && ids.mentor) {
        await sql`
          CREATE TABLE IF NOT EXISTS mentor_assignments (
            id          SERIAL PRIMARY KEY,
            student_id  INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            mentor_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          )
        `;
        await sql`
          INSERT INTO mentor_assignments (student_id, mentor_id)
          VALUES (${ids.student}, ${ids.mentor})
          ON CONFLICT (student_id) DO NOTHING
        `;
      }
      console.log("✅ Dev quick-login accounts synced (student@gmail.com, mentor@gmail.com)");
    }
  } catch (err) {
    console.warn("⚠️ Could not sync env admin/dev users:", err.message);
  }
}

module.exports = { ensureAdminUser };
