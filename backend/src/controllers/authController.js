const authService = require('../services/authService');

class AuthController {
  async register(req, res, next) {
    try {
      const { email, password } = req.body;
      const user = await authService.register(email, password);
      res.status(201).json({
        success: true,
        message: 'User registered successfully. Please verify your email to log in.',
        data: user
      });
    } catch (err) {
      next(err);
    }
  }

  async login(req, res, next) {
    try {
      const { email, password } = req.body;
      const result = await authService.login(email, password);
      res.status(200).json({
        success: true,
        message: 'Login successful',
        data: result
      });
    } catch (err) {
      next(err);
    }
  }

  async verify(req, res, next) {
    try {
      const { token } = req.query;
      await authService.verifyEmailToken(token);
      
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
      // Redirect to frontend login with verified success flag
      res.redirect(`${frontendUrl}/?verified=true`);
    } catch (err) {
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
      // If error, redirect with error query parameter
      res.redirect(`${frontendUrl}/?error=${encodeURIComponent(err.message)}`);
    }
  }
}

module.exports = new AuthController();
