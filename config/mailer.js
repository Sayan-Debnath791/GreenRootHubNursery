// ─── Email via Brevo HTTP API ────────────────────────────────────────────────
// Render's free web services block outbound SMTP ports (25, 465, 587), which
// is why Gmail/Nodemailer (SMTP) works locally but hangs and times out once
// deployed there. Brevo's API sends over plain HTTPS (port 443), which is
// never blocked, so this works on Render's free tier.
//
// Setup (free, no card required):
//   1. Sign up at https://www.brevo.com
//   2. Go to Settings -> SMTP & API -> API Keys -> "Generate a new API key"
//   3. Go to Settings -> Senders -> add & verify the email you want OTPs to
//      come from (they'll email you a confirmation link)
//   4. Set these in Render -> your service -> Environment:
//        BREVO_API_KEY    = the API key from step 2
//        BREVO_SENDER_EMAIL = the verified sender email from step 3
require('dotenv').config();

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';

async function sendViaBrevo({ to, subject, html }) {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;

  if (!apiKey || !senderEmail) {
    throw new Error('BREVO_API_KEY or BREVO_SENDER_EMAIL is not set');
  }

  const res = await fetch(BREVO_API_URL, {
    method: 'POST',
    headers: {
      'accept': 'application/json',
      'api-key': apiKey,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sender: { name: 'GreenRootHub', email: senderEmail },
      to: [{ email: to }],
      subject,
      htmlContent: html,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Brevo API error (${res.status}): ${body}`);
  }

  return res.json();
}

async function sendOTP(email, otp, name = '') {
  const html = `
    <!DOCTYPE html>
    <html>
    <body style="font-family: 'Helvetica Neue', Arial, sans-serif; background: #f5f9f5; margin: 0; padding: 20px;">
      <div style="max-width: 480px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
        <div style="background: linear-gradient(135deg, #2d6a4f, #52b788); padding: 32px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 28px;">🌿 GreenRootHub</h1>
          <p style="color: rgba(255,255,255,0.85); margin: 8px 0 0;">Your Green Partner</p>
        </div>
        <div style="padding: 32px; text-align: center;">
          <h2 style="color: #1b4332; margin: 0 0 8px;">Verification Code</h2>
          <p style="color: #52796f; margin: 0 0 24px;">Hi ${name || 'there'}! Here is your OTP:</p>
          <div style="background: #f0faf4; border: 2px dashed #52b788; border-radius: 12px; padding: 20px; margin: 0 0 24px;">
            <span style="font-size: 42px; font-weight: 800; color: #2d6a4f; letter-spacing: 8px;">${otp}</span>
          </div>
          <p style="color: #74c69d; font-size: 14px;">Valid for <strong>10 minutes</strong>. Do not share with anyone.</p>
        </div>
        <div style="background: #f8fffe; padding: 16px; text-align: center; border-top: 1px solid #d8f3dc;">
          <p style="color: #95d5b2; font-size: 12px; margin: 0;">© 2024 GreenRootHub · Nurturing Nature</p>
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    await sendViaBrevo({ to: email, subject: 'Your GreenRootHub Verification Code', html });
    return { success: true };
  } catch (err) {
    console.error('Email error:', err.message);
    return { success: false, error: err.message };
  }
}

async function sendOrderConfirmation(email, order) {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
      <div style="background: linear-gradient(135deg, #2d6a4f, #52b788); padding: 24px; text-align: center; border-radius: 12px 12px 0 0;">
        <h1 style="color: white; margin: 0;">🌿 GreenRootHub</h1>
      </div>
      <div style="padding: 24px; background: white; border: 1px solid #d8f3dc;">
        <h2 style="color: #2d6a4f;">Order Received! 🎉</h2>
        <p>Hi ${order.customer_name}, we've received your order #${order.id} and it is pending confirmation.</p>
        <p><strong>Total:</strong> ₹${order.total_amount}</p>
        <p><strong>Payment:</strong> Cash on Delivery</p>
        <p><strong>Status:</strong> ${order.status === 'pending' ? 'Pending Confirmation' : order.status}</p>
        <p style="color: #52796f; margin-top: 16px;">We'll notify you as soon as it's confirmed. Happy gardening! 🌱</p>
      </div>
    </div>
  `;

  try {
    await sendViaBrevo({ to: email, subject: `Order Received #${order.id} - GreenRootHub`, html });
  } catch (err) {
    console.error('Order email error:', err.message);
  }
}

module.exports = { sendOTP, sendOrderConfirmation };
