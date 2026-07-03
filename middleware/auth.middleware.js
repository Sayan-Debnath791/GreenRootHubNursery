function requireAuth(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }
  res.status(401).json({ success: false, message: 'Please login to continue' });
}

function requireVerified(req, res, next) {
  if (req.session && req.session.userId && req.session.isVerified) {
    return next();
  }
  res.status(403).json({ success: false, message: 'Please verify your email to continue' });
}

function optionalAuth(req, res, next) {
  // Allow request to continue whether logged in or not
  next();
}

module.exports = { requireAuth, requireVerified, optionalAuth };
