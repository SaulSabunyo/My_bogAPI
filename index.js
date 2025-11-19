// index.js
require('dotenv').config();//
const express = require('express');
const fs = require('fs');
const path = require('path');
const { logActivity } = require('./controllers/logController');
const { userRouter } = require('./routes/userRouter');
const { postRouter } = require('./routes/postRouter');

const app = express();
const LOG_FILE = path.join(__dirname, 'routes', 'blog_activity.log');

// middleware
app.use(express.json());
app.use('/users', userRouter);
app.use('/posts', postRouter);


//view last N lines from the activity log
app.get('/logs/recent/:lines?', (req, res) => {
  const n = parseInt(req.params.lines || '20', 10);
  fs.readFile(LOG_FILE, 'utf8', (err, data) => {
    if (err) return res.status(500).json({ error: 'Cannot read log' });
    const lines = data.trim().split('\n').filter(Boolean);
    const last = lines.slice(-n);
    return res.json({ count: last.length, lines: last });
  });
});

// root
app.get('/', (req, res) => {
  res.send('Blog API (Prisma + Node) — single-file edition');
});

// start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server up on http://localhost:${PORT} (pid ${process.pid})`);
});
