const nodemailer = require('nodemailer');

class MailService {
  constructor() {
    this.smtpUser = process.env.SMTP_USER;
    this.smtpPass = process.env.SMTP_PASS;
    this.smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
    this.smtpPort = Number(process.env.SMTP_PORT) || 587;

    // Initialize SMTP transport only if credentials exist
    if (this.smtpUser && this.smtpPass) {
      this.transporter = nodemailer.createTransport({
        host: this.smtpHost,
        port: this.smtpPort,
        secure: this.smtpPort === 465, // true for 465, false for other ports
        auth: {
          user: this.smtpUser,
          pass: this.smtpPass
        }
      });
      console.log('MailService: Nodemailer SMTP transporter initialized.');
    } else {
      console.log('MailService: No SMTP credentials detected. Operating in Developer Console fallback mode.');
    }
  }

  async sendVerificationEmail(email, token) {
    const baseUrl = process.env.BACKEND_URL || 'http://localhost:5000';
    const verificationUrl = `${baseUrl}/api/auth/verify?token=${token}`;

    if (this.transporter) {
      try {
        const mailOptions = {
          from: `"Agent Hub" <${this.smtpUser}>`,
          to: email,
          subject: 'Verify Your Email Address - Chatbot Platform',
          text: `Thank you for registering! Please verify your email by clicking the link: ${verificationUrl}`,
          html: `
            <div style="font-family: sans-serif; padding: 20px; color: #374151;">
              <h2 style="color: #111111;">Verify Your Email Address</h2>
              <p>Thank you for registering on the AI Chatbot Platform! Please click the button below to verify your account and complete registration:</p>
              <div style="margin: 24px 0;">
                <a href="${verificationUrl}" style="background-color: #111111; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Verify Account</a>
              </div>
              <p style="font-size: 13px; color: #6b7280;">If the button above does not work, copy and paste this link into your browser: <br/> <a href="${verificationUrl}">${verificationUrl}</a></p>
            </div>
          `
        };

        const info = await this.transporter.sendMail(mailOptions);
        console.log(`Verification email sent to ${email}. MessageId: ${info.messageId}`);
        return true;
      } catch (err) {
        console.error('Failed to send verification email via SMTP:', err.message);
        // Fallback to console print if SMTP fails
        this.printConsoleFallback(email, verificationUrl);
        return false;
      }
    } else {
      this.printConsoleFallback(email, verificationUrl);
      return true;
    }
  }

  printConsoleFallback(email, url) {
    console.log('\n==================================================================');
    console.log(`✉️  [DEVELOPER MAIL FALLBACK] Verification link for user: ${email}`);
    console.log(`🔗  Verification URL: ${url}`);
    console.log('==================================================================\n');
  }
}

module.exports = new MailService();
