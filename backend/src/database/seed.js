const pool = require("../config/db");
const env = require("../config/env");
const logger = require("../config/logger");
const { hashPassword } = require("../utils/hash");

async function seedUser(name, email, password, role) {
  const [existing] = await pool.query(`SELECT id FROM users WHERE email = ?`, [email]);
  if (existing.length > 0) {
    logger.info(`Skipped (already exists): ${email}`);
    return;
  }

  const hashed = await hashPassword(password);
  await pool.query(`INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)`, [
    name,
    email,
    hashed,
    role,
  ]);
  logger.info(`Created ${role}: ${email}`);
}

async function seed() {
  if (!env.seed.enabled) {
    logger.info("SEED_ENABLED is not 'true' - skipping seed.");
    process.exit(0);
  }

  try {
    await seedUser(env.seed.librarianName, env.seed.librarianEmail, env.seed.librarianPassword, "librarian");
    await seedUser(env.seed.studentName, env.seed.studentEmail, env.seed.studentPassword, "student");

    logger.info("Seed complete. Login credentials:");
    logger.info(`  librarian: ${env.seed.librarianEmail} / ${env.seed.librarianPassword}`);
    logger.info(`  student:   ${env.seed.studentEmail} / ${env.seed.studentPassword}`);
  } catch (error) {
    logger.error("Seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

seed();
