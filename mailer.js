// mailer.js
const nodemailer = require('nodemailer');
require('dotenv').config();
const logger = require('./logger');

let transporter;
let isEthereal = false;

async function initMailer() {
  if (process.env.USE_ETHEREAL === 'true' || !process.env.SMTP_HOST) {
    // create ethereal test account
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: { user: testAccount.user, pass: testAccount.pass }
    });
    isEthereal = true;
    logger.info(`Ethereal account created: user=${testAccount.user}`);
  } else {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }
}

async function sendAlert({ subject, text, html }) {
  if (!transporter) {
    await initMailer();
  }
  const msg = {
    from: process.env.FROM_EMAIL || 'alerts@example.com',
    to: process.env.ALERT_EMAIL || 'you@example.com',
    subject,
    text,
    html
  };
  const info = await transporter.sendMail(msg);
  const preview = isEthereal ? nodemailer.getTestMessageUrl(info) : null;
  return { info, preview };
}

module.exports = { initMailer, sendAlert };
