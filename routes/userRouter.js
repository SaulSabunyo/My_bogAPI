const express = require('express');
const userRouter = express.Router();

const { createUser, getUser } = require('../controllers/userController');

// routes are relative to mount point (e.g. app.use('/users', userRouter))
userRouter.post('/', createUser);
userRouter.get('/:id', getUser);

module.exports = { userRouter };