const path = require('path');
const fs   = require('fs');

// Resolves where plant images are stored.
// Locally this defaults to the project's ./uploads folder.
// On Render, set UPLOAD_DIR to the mount path of a persistent Disk
// (e.g. /var/data/uploads) so uploaded images survive deploys/restarts.
const UPLOAD_DIR = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.join(__dirname, '..', 'uploads');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

module.exports = { UPLOAD_DIR };
