function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) {
    return next();
  }
  res.status(401).json({ success: false, message: 'Admin access required' });
}

module.exports = { requireAdmin };
