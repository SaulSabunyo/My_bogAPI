# Blog API (Node + Express + Prisma + PostgreSQL)

This is a simple Blog API where users can register and create blog posts.  
It uses Node.js, Express, Prisma ORM and PostgreSQL.  
Most of the logic is written in a single `index.js` file.

---

## How to Run

### 1. Install dependencies
npm install

### 2. Create PostgreSQL database
Create a database called `blogdb` manually or using SQL:
CREATE DATABASE blogdb;


### 3. Configure .env file
Create a `.env` file in the project root:

DATABASE_URL="postgresql://postgres:your_password@localhost:5432/blogdb?schema=public"
PORT=3000

### 4. Set up Prisma
npx prisma generate
npx prisma migrate dev --name init


### 5. Start the server
npm run dev
Server will run on `http://localhost:3000`

---

## API Endpoints

| METHOD | ENDPOINT     | DESCRIPTION          |
|--------|--------------|----------------------|
| POST   | /users       | Create a new user    |
| GET    | /users/:id   | Get user by ID       |
| POST   | /posts       | Create a new post    |
| GET    | /posts       | Get all posts        |
| GET    | /posts/:id   | Get single post      |
| PUT    | /posts/:id   | Update a post        |
| DELETE | /posts/:id   | Delete a post        |

---

## Logging

Every time a post is created or deleted, a log is stored in `blog_activity.log`.

---

## Notes

- Passwords are stored in plain text (for learning purposes only).
- Prisma is used to interact with PostgreSQL.
- Log file persists even if the server restarts.

---
