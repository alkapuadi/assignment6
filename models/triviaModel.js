/**
 * triviaModel.js
 * Data-access layer for Triviabook. Every SQL query lives here;
 * controllers call these functions and never touch the database directly.
 * All queries are parameterized to prevent SQL injection.
 */

"use strict";

const pool = require("../db/connection");

/**
 * Returns the names of all topics, alphabetically.
 * @returns {Promise<string[]>}
 */
async function getAllTopics() {
  const { rows } = await pool.query("SELECT name FROM topics ORDER BY name");
  return rows.map((row) => row.name);
}

/**
 * Finds a topic by name (case-insensitive).
 * @param {string} name
 * @returns {Promise<{id: number, name: string} | undefined>}
 */
async function getTopicByName(name) {
  const { rows } = await pool.query(
    "SELECT id, name FROM topics WHERE name = LOWER($1)",
    [name]
  );
  return rows[0];
}

/**
 * Returns the questions for a topic, optionally filtered by difficulty
 * and capped by limit. Answers are included.
 * @param {number} topicId
 * @param {{difficulty?: string, limit?: number}} options
 * @returns {Promise<object[]>}
 */
async function getQuestionsByTopic(topicId, { difficulty, limit } = {}) {
  const params = [topicId];
  let sql = `
    SELECT q.id, t.name AS topic, q.question, q.answer, q.difficulty
    FROM questions q
    JOIN topics t ON t.id = q.topic_id
    WHERE q.topic_id = $1`;

  if (difficulty) {
    params.push(difficulty);
    sql += ` AND q.difficulty = $${params.length}`;
  }

  sql += " ORDER BY q.id";

  if (limit) {
    params.push(limit);
    sql += ` LIMIT $${params.length}`;
  }

  const { rows } = await pool.query(sql, params);
  return rows;
}

/**
 * Returns one random question WITHOUT its answer.
 * @returns {Promise<object | undefined>}
 */
async function getRandomQuestion() {
  const { rows } = await pool.query(`
    SELECT q.id, t.name AS topic, q.question, q.difficulty
    FROM questions q
    JOIN topics t ON t.id = q.topic_id
    ORDER BY RANDOM()
    LIMIT 1`);
  return rows[0];
}

/**
 * Finds a single question (including its answer) by id.
 * @param {number} id
 * @returns {Promise<object | undefined>}
 */
async function getQuestionById(id) {
  const { rows } = await pool.query(
    "SELECT id, question, answer FROM questions WHERE id = $1",
    [id]
  );
  return rows[0];
}

/**
 * Adds a question, creating the topic first if it doesn't exist yet.
 * Runs in a transaction so a topic is never created without its question.
 * @param {{topic: string, question: string, answer: string, difficulty: string}} data
 * @returns {Promise<number>} the topic id the question was added to
 */
async function addQuestion({ topic, question, answer, difficulty }) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Insert the topic if new; either way, get its id back.
    const topicResult = await client.query(
      `INSERT INTO topics (name) VALUES (LOWER($1))
       ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [topic]
    );
    const topicId = topicResult.rows[0].id;

    await client.query(
      "INSERT INTO questions (topic_id, question, answer, difficulty) VALUES ($1, $2, $3, $4)",
      [topicId, question, answer, difficulty]
    );

    await client.query("COMMIT");
    return topicId;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  getAllTopics,
  getTopicByName,
  getQuestionsByTopic,
  getRandomQuestion,
  getQuestionById,
  addQuestion
};
