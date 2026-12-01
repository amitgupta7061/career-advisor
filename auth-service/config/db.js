const path = require("path");
require("dotenv").config();
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });
const { neon } = require("@neondatabase/serverless");

let sql;

function withRetry(rawSql, maxRetries = 3) {
  const isTransient = (err) => {
    const msg = `${err?.message || ""} ${err?.sourceError?.message || ""} ${err?.sourceError?.cause?.code || ""}`;
    return /fetch failed|UND_ERR_CONNECT_TIMEOUT|ConnectTimeoutError|ECONNRESET|ETIMEDOUT/i.test(msg);
  };

  return new Proxy(rawSql, {
    apply(target, thisArg, args) {
      const attempt = async (n) => {
        try {
          return await Reflect.apply(target, thisArg, args);
        } catch (err) {
          if (n < maxRetries && isTransient(err)) {
            await new Promise((r) => setTimeout(r, 300 * n));
            return attempt(n + 1);
          }
          throw err;
        }
      };
      return attempt(1);
    },
  });
}

/**
 * Get or create the Neon DB connection.
 * Uses the serverless driver which works over HTTP — no persistent connections needed.
 */
function getDb() {
  if (!sql) {
    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL environment variable is not set. Please set it in .env");
    }
    sql = withRetry(neon(process.env.DATABASE_URL));
    console.log("✅ Neon DB connection established");
  }
  return sql;
}

module.exports = { getDb };
