# Triviabook

A Node/Express API backed by a Neon Postgres database for storing and playing trivia questions. Built for CSC 372, Assignment 6.

**Live app:** https://YOUR-APP-NAME.onrender.com <!-- replace with your Render URL -->

Try the API directly: https://YOUR-APP-NAME.onrender.com/triviabook/topics

## Project structure

```
server.js                        Entry point: Express setup, static files, error handling
db/connection.js                 Shared Postgres connection pool (reads DATABASE_URL)
db/schema.sql                    Table definitions
db/setup.js                      Creates tables and seeds starter data on first run
models/triviaModel.js            All SQL queries (model)
controllers/triviaController.js  Request validation and responses (controller)
routes/triviaRoutes.js           URL-to-controller mapping (router)
public/                          Front-end page for using the API in a browser
```

## Database schema

**topics**

| Column | Type         | Notes                          |
|--------|--------------|--------------------------------|
| id     | SERIAL       | Primary key                    |
| name   | VARCHAR(100) | Unique, not null, stored lowercase |

**questions**

| Column     | Type        | Notes                                              |
|------------|-------------|----------------------------------------------------|
| id         | SERIAL      | Primary key                                        |
| topic_id   | INTEGER     | Not null, foreign key → `topics(id)`, `ON DELETE CASCADE` |
| question   | TEXT        | Not null                                           |
| answer     | TEXT        | Not null                                           |
| difficulty | VARCHAR(10) | Not null, must be `easy`, `medium`, or `hard`      |

One topic has many questions.

## Setup

1. Clone the repository and install dependencies:
   ```bash
   git clone https://github.com/alkapuadi/assignment6.git
   cd assignment6
   npm install
   ```
2. Create a project at [neon.tech](https://neon.tech) and copy its connection string.
3. Create a `.env` file in the project root (see `.env.example`):
   ```
   DATABASE_URL=postgresql://user:password@your-neon-host/neondb?sslmode=require
   ```
4. Start the server:
   ```bash
   npm start
   ```
   On first start the tables are created and seeded with the starter science and geography questions. You can also run `npm run setup` to do only that step.
5. Open http://localhost:3000 for the front end, or call the endpoints below.

### Deploying to Render

- New → Web Service → connect this repo
- Build command: `npm install`
- Start command: `npm start`
- Environment: add `DATABASE_URL` with the Neon connection string

## Endpoints

All endpoints are under `/triviabook` and return JSON.

| Method | Path                    | Description |
|--------|-------------------------|-------------|
| GET    | `/triviabook/topics`       | List all topic names. |
| GET    | `/triviabook/topic/:topic` | List the questions in a topic. Optional query params: `limit` (positive integer) and `difficulty` (`easy`, `medium`, `hard`). Returns **404** if the topic doesn't exist and **400** for an invalid `limit` or `difficulty`. |
| GET    | `/triviabook/random`       | One random question (`id`, `topic`, `question`, `difficulty`). The answer is not included. |
| POST   | `/triviabook/answer`       | Body: `{ "id": 1, "guess": "mars" }`. Returns `{ id, correct, answer }`. The comparison ignores case and leading/trailing whitespace. Returns **400** if `id` or `guess` is missing and **404** if the question doesn't exist. |
| POST   | `/triviabook/question/add` | Body: `{ "topic", "question", "answer", "difficulty" }`. Adds the question, creating the topic if needed, and returns **201** with the updated list of questions for that topic. Returns **400** if a field is missing or `difficulty` is invalid. |

### Examples

```
GET /triviabook/topic/science?difficulty=easy&limit=1
→ 200 [{ "id": 1, "topic": "science", "question": "What planet is known as the Red Planet?", "answer": "Mars", "difficulty": "easy" }]

POST /triviabook/answer   { "id": 1, "guess": "  MARS " }
→ 200 { "id": 1, "correct": true, "answer": "Mars" }

GET /triviabook/topic/history
→ 404 { "error": "Topic 'history' was not found." }
```
