const express = require('express');
const router = express.Router();

// Re-export logging helpers from the controllers folder so there is a single implementation
const { logActivity } = require('../controllers/logController');

module.exports = { router, logActivity };