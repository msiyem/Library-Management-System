const mysql = require("mysql2/promise");
const env = require("./env");

const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  // TLS is opt-in because local MySQL and some development proxies present
  // self-signed certificates. Set DB_SSL=true when the database requires TLS.
  ssl: env.db.ssl ? { minVersion: "TLSv1.2" } : undefined,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true, // return DATE/DATETIME columns as plain strings instead of JS Date objects
});

module.exports = pool;
