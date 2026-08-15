const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const userRepository = require('../repositories/userRepository');
const mailService = require('./mailService');
const { User } = require('../config/db'); // direct access for verification updates

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-chatbot-key-12345';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

class AuthService {
  async register(email, password) {
    if (!email || !password) {
      throw new Error('Email and password are required');
    }

    const existingUser = await userRepository.findByEmail(email);
    if (existingUser) {
      throw new Error('Email already registered');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const verificationToken = crypto.randomBytes(32).toString('hex');

    // Create user in DB (is_verified is false by default)
    const user = await User.create({
      email,
      password_hash: passwordHash,
      verification_token: verificationToken,
      is_verified: false
    });

    // Send email (async, do not block registration response)
    mailService.sendVerificationEmail(email, verificationToken);

    const plain = user.toObject();
    plain.id = plain._id.toString();
    delete plain.password_hash;
    delete plain.verification_token;

    return plain;
  }

  async login(email, password) {
    if (!email || !password) {
      throw new Error('Email and password are required');
    }

    // Find the user directly via mongoose to get is_verified and password_hash
    const user = await User.findOne({ email });
    if (!user) {
      throw new Error('Invalid email or password');
    }

    // Check password match
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      throw new Error('Invalid email or password');
    }

    // BLOCK login if account is not verified
    if (!user.is_verified) {
      throw new Error('Please verify your email address before logging in. Check your inbox or terminal console logs for the verification link.');
    }

    const token = jwt.sign({ id: user._id.toString(), email: user.email }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN
    });

    return {
      token,
      user: {
        id: user._id.toString(),
        email: user.email
      }
    };
  }

  verifyToken(token) {
    try {
      return jwt.verify(token, JWT_SECRET);
    } catch (err) {
      throw new Error('Invalid or expired token');
    }
  }

  async verifyEmailToken(token) {
    if (!token) {
      throw new Error('Verification token is required');
    }

    const user = await User.findOne({ verification_token: token });
    if (!user) {
      throw new Error('Invalid or expired verification token');
    }

    user.is_verified = true;
    user.verification_token = undefined; // clear token
    await user.save();

    return true;
  }
}

module.exports = new AuthService();
