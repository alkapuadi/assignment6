/**
 * triviaController.js
 * Request handlers for the /triviabook routes. Each handler validates
 * the incoming request, calls the model, and sends a JSON response
 * with an appropriate HTTP status code.
 */

"use strict";

const triviaModel = require("../models/triviaModel");

const VALID_DIFFICULTIES = ["easy", "medium", "hard"];

/**
 * Returns true if value is a non-empty string after trimming.
 * @param {*} value
 * @returns {boolean}
 */
function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * GET /triviabook/topics
 * Responds with a list of all topic names.
 */
async function getTopics(req, res, next) {
  try {
    const topics = await triviaModel.getAllTopics();
    res.json(topics);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /triviabook/topic/:topic?limit=&difficulty=
 * Responds with the questions for a topic. Optional query parameters:
 *   limit      - positive integer capping the number of results
 *   difficulty - easy | medium | hard
 */
async function getQuestionsForTopic(req, res, next) {
  try {
    const { topic } = req.params;
    const { limit, difficulty } = req.query;

    let parsedLimit;
    if (limit !== undefined) {
      parsedLimit = Number(limit);
      if (!Number.isInteger(parsedLimit) || parsedLimit < 1) {
        return res.status(400).json({ error: "limit must be a positive integer." });
      }
    }

    let normalizedDifficulty;
    if (difficulty !== undefined) {
      normalizedDifficulty = String(difficulty).trim().toLowerCase();
      if (!VALID_DIFFICULTIES.includes(normalizedDifficulty)) {
        return res.status(400).json({
          error: `difficulty must be one of: ${VALID_DIFFICULTIES.join(", ")}.`
        });
      }
    }

    const topicRow = await triviaModel.getTopicByName(topic.trim());
    if (!topicRow) {
      return res.status(404).json({ error: `Topic '${topic}' was not found.` });
    }

    const questions = await triviaModel.getQuestionsByTopic(topicRow.id, {
      limit: parsedLimit,
      difficulty: normalizedDifficulty
    });
    res.json(questions);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /triviabook/random
 * Responds with one random question (no answer included).
 */
async function getRandomQuestion(req, res, next) {
  try {
    const question = await triviaModel.getRandomQuestion();
    if (!question) {
      return res.status(404).json({ error: "There are no questions in the database yet." });
    }
    res.json(question);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /triviabook/answer
 * Body: { id, guess }
 * Responds with whether the guess is correct (case-insensitive,
 * ignoring leading/trailing whitespace) and the correct answer.
 */
async function checkAnswer(req, res, next) {
  try {
    const { id, guess } = req.body || {};

    if (id === undefined || id === null || id === "" || guess === undefined || guess === null) {
      return res.status(400).json({ error: "Both 'id' and 'guess' are required." });
    }

    const questionId = Number(id);
    if (!Number.isInteger(questionId) || questionId < 1) {
      return res.status(400).json({ error: "'id' must be a positive integer." });
    }

    const question = await triviaModel.getQuestionById(questionId);
    if (!question) {
      return res.status(404).json({ error: `Question with id ${questionId} was not found.` });
    }

    const correct =
      String(guess).trim().toLowerCase() === question.answer.trim().toLowerCase();

    res.json({ id: question.id, correct, answer: question.answer });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /triviabook/question/add
 * Body: { topic, question, answer, difficulty }
 * Adds the question (creating the topic if needed) and responds with
 * the updated list of questions for that topic.
 */
async function addQuestion(req, res, next) {
  try {
    const { topic, question, answer, difficulty } = req.body || {};

    const missing = ["topic", "question", "answer", "difficulty"].filter(
      (field) => !isNonEmptyString(req.body?.[field])
    );
    if (missing.length > 0) {
      return res.status(400).json({ error: `Missing required field(s): ${missing.join(", ")}.` });
    }

    const normalizedDifficulty = difficulty.trim().toLowerCase();
    if (!VALID_DIFFICULTIES.includes(normalizedDifficulty)) {
      return res.status(400).json({
        error: `difficulty must be one of: ${VALID_DIFFICULTIES.join(", ")}.`
      });
    }

    const topicId = await triviaModel.addQuestion({
      topic: topic.trim(),
      question: question.trim(),
      answer: answer.trim(),
      difficulty: normalizedDifficulty
    });

    const questions = await triviaModel.getQuestionsByTopic(topicId);
    res.status(201).json(questions);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getTopics,
  getQuestionsForTopic,
  getRandomQuestion,
  checkAnswer,
  addQuestion
};
