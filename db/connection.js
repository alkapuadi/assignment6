/**
 * connection.js
 * Creates a single shared Postgres connection pool for the app.
 * The connection string comes from the DATABASE_URL environment variable
 * (set in .env locally, and in the Render dashboard in production).
 */

"use strict";

require("dotenv").config();
const { Pool } = require("pg");

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set. Add it to your .env file.");
}

// Neon requires SSL. The "?sslmode=require" at the end of the Neon
// connection string turns it on, so no extra SSL options are needed here.
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

module.exports = pool;
