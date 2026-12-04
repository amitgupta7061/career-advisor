const path = require("path");
require("dotenv").config();
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });
const { neon } = require("@neondatabase/serverless");

async function initDatabase() {
  const sql = neon(process.env.DATABASE_URL);
  console.log("🔧 Initializing Opportunity Service tables...\n");

  // 1. Opportunities table
  await sql`
    CREATE TABLE IF NOT EXISTS opportunities (
      id SERIAL PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      company VARCHAR(255) NOT NULL,
      company_logo TEXT,
      opportunity_type VARCHAR(50) NOT NULL CHECK (opportunity_type IN ('job', 'internship', 'hackathon', 'scholarship')),
      location VARCHAR(150) NOT NULL,
      is_remote BOOLEAN DEFAULT false,
      experience_level VARCHAR(50) DEFAULT 'entry_level',
      stipend_or_ctc VARCHAR(100),
      description TEXT,
      required_skills TEXT[] DEFAULT '{}',
      apply_url TEXT,
      deadline DATE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `;
  console.log("  ✅ opportunities table created");

  // 2. Opportunity Bookmarks
  await sql`
    CREATE TABLE IF NOT EXISTS opportunity_bookmarks (
      id SERIAL PRIMARY KEY,
      user_id INT NOT NULL,
      opportunity_id INT NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, opportunity_id)
    )
  `;
  console.log("  ✅ opportunity_bookmarks table created");

  // 3. Opportunity Applications tracker
  await sql`
    CREATE TABLE IF NOT EXISTS opportunity_applications (
      id SERIAL PRIMARY KEY,
      user_id INT NOT NULL,
      opportunity_id INT NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
      status VARCHAR(50) DEFAULT 'applied' CHECK (status IN ('applied', 'in_review', 'interviewing', 'offered', 'rejected')),
      notes TEXT,
      applied_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, opportunity_id)
    )
  `;
  console.log("  ✅ opportunity_applications table created");

  // 4. Note for real opportunities sync
  const opportunitiesCount = await sql`SELECT COUNT(*) FROM opportunities`;
  if (parseInt(opportunitiesCount[0].count) === 0) {
    console.log("\nℹ️  opportunities table is empty. Run `node scripts/syncRealOpportunities.js` to populate live opportunities.");
  }

  console.log("\n✨ Opportunity Service DB initialization complete!\n");
}

initDatabase().catch(console.error);
