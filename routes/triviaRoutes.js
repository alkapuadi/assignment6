/**
 * triviaRoutes.js
 * Maps the /triviabook URL paths to their controller functions.
 * Mounted at /triviabook in server.js.
 */

"use strict";

const express = require("express");
const triviaController = require("../controllers/triviaController");

const router = express.Router();

router.get("/topics", triviaController.getTopics);
router.get("/topic/:topic", triviaController.getQuestionsForTopic);
router.get("/random", triviaController.getRandomQuestion);
router.post("/answer", triviaController.checkAnswer);
router.post("/question/add", triviaController.addQuestion);

module.exports = router;
