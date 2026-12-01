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
  } catch (err) {
    console.warn("⚠️ Could not sync env admin user:", err.message);
  }
}

module.exports = { ensureAdminUser };
