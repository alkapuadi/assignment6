/**
 * server.js
 * Entry point for Triviabook. Configures Express, serves the static
 * front end from /public, mounts the API routes, and starts listening
 * once the database tables are ready.
 */

"use strict";

require("dotenv").config();
const path = require("path");
const express = require("express");
const triviaRoutes = require("./routes/triviaRoutes");
const setupDatabase = require("./db/setup");

const app = express();
const PORT = process.env.PORT || 3000;

// Parse JSON and HTML form bodies.
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Front-end page for trying the API in a browser.
app.use(express.static(path.join(__dirname, "public")));

// API routes.
app.use("/triviabook", triviaRoutes);

// Unknown routes.
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found.` });
});

// Central error handler: malformed JSON gets a 400, anything else a 500.
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Request body is not valid JSON." });
  }
  console.error(err);
  res.status(500).json({ error: "Internal server error." });
});

setupDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Triviabook running at http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Could not set up the database:", err.message);
    process.exit(1);
  });
