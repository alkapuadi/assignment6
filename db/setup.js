/**
 * setup.js
 * Creates the database tables (if they don't exist) and inserts the seed
 * data the first time the app runs against an empty database.
 * Called automatically when the server starts, and can also be run
 * directly with `npm run setup`.
 */

"use strict";

const fs = require("fs");
const path = require("path");
const pool = require("./connection");

// Seed data provided in the assignment specification.
const seedData = {
  science: [
    { question: "What planet is known as the Red Planet?", answer: "Mars", difficulty: "easy" },
    { question: "What is the chemical symbol for gold?", answer: "Au", difficulty: "medium" },
    { question: "What is the powerhouse of the cell?", answer: "Mitochondria", difficulty: "easy" }
  ],
  geography: [
    { question: "What is the capital of Australia?", answer: "Canberra", difficulty: "medium" },
    { question: "Which river flows through Cairo?", answer: "The Nile", difficulty: "easy" }
  ]
};

/**
 * Creates the tables and seeds them only when the topics table is empty,
 * so restarting the server never duplicates data.
 */
async function setupDatabase() {
  const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
  await pool.query(schema);

  const { rows } = await pool.query("SELECT COUNT(*)::int AS count FROM topics");
  if (rows[0].count > 0) {
    return;
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const [topicName, questions] of Object.entries(seedData)) {
      const topicResult = await client.query(
        "INSERT INTO topics (name) VALUES ($1) RETURNING id",
        [topicName]
      );
      const topicId = topicResult.rows[0].id;

      for (const q of questions) {
        await client.query(
          "INSERT INTO questions (topic_id, question, answer, difficulty) VALUES ($1, $2, $3, $4)",
          [topicId, q.question, q.answer, q.difficulty]
        );
      }
    }
    await client.query("COMMIT");
    console.log("Database seeded with starter questions.");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

// Allow running this file directly: `node db/setup.js`
if (require.main === module) {
  setupDatabase()
    .then(() => {
      console.log("Database setup complete.");
      return pool.end();
    })
    .catch((err) => {
      console.error("Database setup failed:", err.message);
      process.exit(1);
    });
}

module.exports = setupDatabase;
