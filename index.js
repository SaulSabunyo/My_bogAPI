// index.js


require('dotenv').config();
const express = require('express');
const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

const app = express();
const prisma = new PrismaClient();
const LOG_FILE = path.join(__dirname, 'blog_activity.log');

// middleware
app.use(express.json());

// small helper: ensure log file exists
function ensureLogFile() {
  try {
    if (!fs.existsSync(LOG_FILE)) {
      fs.writeFileSync(LOG_FILE, '', { flag: 'wx' }); // create empty file
    }
  } catch (err) {
    console.error('Could not create log file:', err);
  }
}
ensureLogFile();

// human-ish logging function
function logActivity(entry) {
  const time = new Date().toISOString();
  const line = `[${time}] ${entry}\n`;
  // append, but don't crash if logging fails
  fs.appendFile(LOG_FILE, line, (err) => {
    if (err) {
      console.error('Failed to write to log:', err);
    }
  });
}

// ---------- Routes----------

// Create a new user (author)
app.post('/users', async (req, res) => {
  const { username, email, password } = req.body || {};
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'username, email and password are required' });
  }

  try {
    // check existing email
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: 'A user with that email already exists' });
    }

    // plain password as requested (note: insecure in real apps)
    const user = await prisma.user.create({
      data: { username, email, password },
      select: { id: true, username: true, email: true, createdAt: true },
    });

    return res.status(201).json(user);
  } catch (err) {
    console.error('Error creating user:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// Get a user by id
app.get('/users/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid user id' });

  try {
    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true, username: true, email: true, createdAt: true },
    });
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json(user);
  } catch (err) {
    console.error('Error fetching user:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// Create a new post (must provide authorId)
app.post('/posts', async (req, res) => {
  const { title, content, authorId } = req.body || {};
  if (!title || !content || !authorId) {
    return res.status(400).json({ error: 'title, content and authorId are required' });
  }

  try {
    // check author exists
    const author = await prisma.user.findUnique({ where: { id: Number(authorId) } });
    if (!author) return res.status(404).json({ error: 'Author not found' });

    const post = await prisma.post.create({
      data: {
        title,
        content,
        author: { connect: { id: Number(authorId) } },
      },
      include: { author: true },
    });

    // Log creation
    logActivity(`POST_CREATED id=${post.id} title="${post.title}" authorId=${post.authorId} author=${post.author.username}`);

    // return the created post with author username (but not author password)
    const safe = {
      id: post.id,
      title: post.title,
      content: post.content,
      author: { id: post.author.id, username: post.author.username, email: post.author.email },
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
    };
    return res.status(201).json(safe);
  } catch (err) {
    console.error('Error creating post:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// Get all posts (with author username)
app.get('/posts', async (req, res) => {
  try {
    const posts = await prisma.post.findMany({
      orderBy: { createdAt: 'desc' },
      include: { author: true },
    });

    const payload = posts.map((p) => ({
      id: p.id,
      title: p.title,
      content: p.content,
      author: { id: p.author.id, username: p.author.username },
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    }));

    return res.json(payload);
  } catch (err) {
    console.error('Error listing posts:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// Get single post by ID (including author details)
app.get('/posts/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid post id' });

  try {
    const post = await prisma.post.findUnique({
      where: { id },
      include: { author: true },
    });
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const payload = {
      id: post.id,
      title: post.title,
      content: post.content,
      author: { id: post.author.id, username: post.author.username, email: post.author.email },
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
    };
    return res.json(payload);
  } catch (err) {
    console.error('Error fetching post:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// Update post title or content
app.put('/posts/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { title, content } = req.body || {};
  if (!id) return res.status(400).json({ error: 'Invalid post id' });
  if (!title && !content) return res.status(400).json({ error: 'Nothing to update' });

  try {
    // optimistic: attempt update; let prisma throw if not found
    const post = await prisma.post.update({
      where: { id },
      data: {
        ...(title ? { title } : {}),
        ...(content ? { content } : {}),
      },
      include: { author: true },
    });

    return res.json({
      id: post.id,
      title: post.title,
      content: post.content,
      author: { id: post.author.id, username: post.author.username },
      updatedAt: post.updatedAt,
    });
  } catch (err) {
    // check for not found - Prisma throws a specific code
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'Post not found' });
    }
    console.error('Error updating post:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// Delete post by ID
app.delete('/posts/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid post id' });

  try {
    // fetch first to include author for logging
    const post = await prisma.post.findUnique({ where: { id }, include: { author: true } });
    if (!post) return res.status(404).json({ error: 'Post not found' });

    await prisma.post.delete({ where: { id } });

    // log deletion
    logActivity(`POST_DELETED id=${post.id} title="${post.title}" authorId=${post.authorId} author=${post.author.username}`);

    return res.json({ message: 'Post deleted' });
  } catch (err) {
    console.error('Error deleting post:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// Optional: view last N lines from the activity log (handy)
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
