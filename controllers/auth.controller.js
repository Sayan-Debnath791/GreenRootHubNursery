const { User, EmailOTP } = require('../config/db');
const { sendOTP } = require('../config/mailer');

function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Accepts 10-digit Indian mobile numbers, optionally prefixed with +91/91/0
function isValidPhone(phone) {
  if (!phone) return false;
  const digits = phone.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
  return /^[6-9]\d{9}$/.test(digits);
}

async function sendVerificationOTP(req, res) {
  const { email, name, phone } = req.body;

  if (!email) return res.status(400).json({ success: false, message: 'Email is required' });

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) return res.status(400).json({ success: false, message: 'Invalid email address' });

  if (!phone || !phone.trim()) return res.status(400).json({ success: false, message: 'Mobile number is required' });
  if (!isValidPhone(phone)) return res.status(400).json({ success: false, message: 'Enter a valid 10-digit mobile number' });

  const otp       = generateOTP();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await EmailOTP.deleteMany({ email });
  await EmailOTP.create({ email, otp, expires_at: expiresAt });

  const emailResult = await sendOTP(email, otp, name);

  if (emailResult.success) {
    res.json({ success: true, message: 'OTP sent to your email' });
  } else {
    console.log(`DEV OTP for ${email}: ${otp}`);
    res.json({
      success: true,
      message: 'OTP sent (check server logs if email not received)',
      dev_otp: process.env.NODE_ENV === 'development' ? otp : undefined,
    });
  }
}

async function verifyOTPAndLogin(req, res) {
  const { email, otp, name, phone } = req.body;

  if (!email || !otp) return res.status(400).json({ success: false, message: 'Email and OTP are required' });

  const otpRecord = await EmailOTP.findOne({ email, otp }).sort({ created_at: -1 });

  if (!otpRecord) return res.status(400).json({ success: false, message: 'Invalid OTP' });

  if (new Date() > otpRecord.expires_at) {
    await EmailOTP.deleteMany({ email });
    return res.status(400).json({ success: false, message: 'OTP has expired. Please request a new one.' });
  }

  let user = await User.findOne({ email });

  if (!user) {
    if (!phone || !isValidPhone(phone))
      return res.status(400).json({ success: false, message: 'A valid mobile number is required' });

    user = await User.create({
      name: name || email.split('@')[0],
      email,
      phone: phone.trim(),
      is_verified: true,
    });
  } else {
    user.is_verified = true;
    if (name)  user.name  = name;
    if (phone && isValidPhone(phone)) user.phone = phone.trim();
    await user.save();
  }

  await EmailOTP.deleteMany({ email });

  req.session.userId    = user._id.toString();
  req.session.userEmail = user.email;
  req.session.userName  = user.name;
  req.session.isVerified = true;

  res.json({
    success: true,
    message: 'Login successful',
    user: { id: user._id, name: user.name, email: user.email, phone: user.phone },
  });
}

async function getProfile(req, res) {
  if (!req.session.userId) return res.json({ loggedIn: false });

  const user = await User.findById(req.session.userId).select('name email phone is_verified created_at');

  if (!user) {
    req.session.destroy();
    return res.json({ loggedIn: false });
  }

  res.json({ loggedIn: true, user });
}

function logout(req, res) {
  req.session.destroy(err => {
    if (err) console.error('Session destroy error:', err);
    res.json({ success: true, message: 'Logged out successfully' });
  });
}

module.exports = { sendVerificationOTP, verifyOTPAndLogin, getProfile, logout };
