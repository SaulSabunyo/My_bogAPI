const prisma = require('./prismaClient');
const { logActivity } = require('./logController');

// Create a new post (must provide authorId)
async function createPost(req, res) {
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
}

// Get all posts (with author username)
async function listPosts(req, res) {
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
}

// Get single post by ID (including author details)
async function getPost(req, res) {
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
}

// Update post title or content
async function updatePost(req, res) {
  const id = Number(req.params.id);
  const { title, content } = req.body || {};
  if (!id) return res.status(400).json({ error: 'Invalid post id' });
  if (!title && !content) return res.status(400).json({ error: 'Nothing to update' });

  try {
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
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'Post not found' });
    }
    console.error('Error updating post:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}

// Delete post by ID
async function deletePost(req, res) {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid post id' });

  try {
    const post = await prisma.post.findUnique({ where: { id }, include: { author: true } });
    if (!post) return res.status(404).json({ error: 'Post not found' });

    await prisma.post.delete({ where: { id } });

    logActivity(`POST_DELETED id=${post.id} title="${post.title}" authorId=${post.authorId} author=${post.author.username}`);

    return res.json({ message: 'Post deleted' });
  } catch (err) {
    console.error('Error deleting post:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}

module.exports = { createPost, listPosts, getPost, updatePost, deletePost };
