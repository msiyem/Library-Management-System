require("dotenv").config();

const configuredBackupTimeout = Number(process.env.DATABASE_BACKUP_TIMEOUT_MS);
const databaseBackupTimeoutMs = Number.isFinite(configuredBackupTimeout) && configuredBackupTimeout >= 1_000
  ? Math.min(configuredBackupTimeout, 24 * 60 * 60 * 1000)
  : 15 * 60 * 1000;

function required(name, fallback) {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

module.exports = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  mysqldumpPath: process.env.MYSQLDUMP_PATH || null,
  databaseBackupTimeoutMs,

  db: {
    host: required("DB_HOST", "localhost"),
    port: Number(process.env.DB_PORT) || 3306,
    user: required("DB_USER", "root"),
    password: process.env.DB_PASSWORD ?? "",
    database: required("DB_NAME", "iict_library"),
    ssl: process.env.DB_SSL === "true",
  },

  jwt: {
    secret: required("JWT_SECRET"),
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  },

  bcryptSaltRounds: Number(process.env.BCRYPT_SALT_ROUNDS) || 10,

  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
    folder: process.env.CLOUDINARY_FOLDER || "library/covers",
  },

  corsOrigins: (process.env.CORS_ORIGINS || "http://localhost:3000")
    .split(",")
    .map((origin) => origin.trim()),

  seed: {
    enabled: process.env.SEED_ENABLED === "true",
    librarianName: process.env.SEED_LIBRARIAN_NAME || "Head Librarian",
    librarianEmail: process.env.SEED_LIBRARIAN_EMAIL || "librarian@iict.edu",
    librarianPassword: process.env.SEED_LIBRARIAN_PASSWORD || "Librarian@123",
    studentName: process.env.SEED_STUDENT_NAME || "Test Student",
    studentEmail: process.env.SEED_STUDENT_EMAIL || "student@iict.edu",
    studentPassword: process.env.SEED_STUDENT_PASSWORD || "Student@123",
  },
};
