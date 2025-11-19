const fs = require('fs');
const path = require('path');

// store logs next to the routers folder to match previous behavior
const LOG_FILE = path.join(__dirname, '..', 'routes', 'blog_activity.log');

function ensureLogFile() {
  try {
    if (!fs.existsSync(LOG_FILE)) {
      fs.writeFileSync(LOG_FILE, '', { flag: 'wx' });
    }
  } catch (err) {
    console.error('Could not create log file:', err);
  }
}

ensureLogFile();

function logActivity(entry) {
  const time = new Date().toISOString();
  const line = `[${time}] ${entry}\n`;
  fs.appendFile(LOG_FILE, line, (err) => {
    if (err) {
      console.error('Failed to write to log:', err);
    }
  });
}

module.exports = { logActivity, LOG_FILE };
