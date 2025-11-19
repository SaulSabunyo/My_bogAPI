const express = require('express');
const postRouter = express.Router();

const {
  createPost,
  listPosts,
  getPost,
  updatePost,
  deletePost,
} = require('../controllers/postController');

// Routes are relative to the mount path (e.g. app.use('/posts', postRouter))
postRouter.post('/', createPost);
postRouter.get('/', listPosts);
postRouter.get('/:id', getPost);
postRouter.put('/:id', updatePost);
postRouter.delete('/:id', deletePost);

module.exports = { postRouter };