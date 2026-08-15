const sessionService = require('../services/sessionService');

class SessionController {
  async createSession(req, res, next) {
    try {
      const { projectId } = req.params;
      const { name } = req.body;
      const userId = req.user.id;
      
      const session = await sessionService.createSession(projectId, name, userId);
      res.status(201).json({
        success: true,
        message: 'Chat session created successfully',
        data: session
      });
    } catch (err) {
      next(err);
    }
  }

  async getSessions(req, res, next) {
    try {
      const { projectId } = req.params;
      const userId = req.user.id;
      
      const sessions = await sessionService.getSessions(projectId, userId);
      res.status(200).json({
        success: true,
        data: sessions
      });
    } catch (err) {
      next(err);
    }
  }

  async deleteSession(req, res, next) {
    try {
      const { sessionId } = req.params;
      const userId = req.user.id;
      
      await sessionService.deleteSession(sessionId, userId);
      res.status(200).json({
        success: true,
        message: 'Chat session deleted successfully'
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new SessionController();
