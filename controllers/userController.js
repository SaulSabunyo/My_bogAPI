const prisma = require('./prismaClient');

// Create a new user (author)
async function createUser(req, res) {
  const { username, email, password } = req.body || {};
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'username, email and password are required' });
  }

  try {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: 'A user with that email already exists' });
    }

    const user = await prisma.user.create({
      data: { username, email, password },
      select: { id: true, username: true, email: true, createdAt: true },
    });

    return res.status(201).json(user);
  } catch (err) {
    console.error('Error creating user:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}

// Get a user by id
async function getUser(req, res) {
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
}

module.exports = { createUser, getUser };
