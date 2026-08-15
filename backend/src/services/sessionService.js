const sessionRepository = require('../repositories/sessionRepository');
const projectService = require('./projectService');
const { Message } = require('../config/db');

class SessionService {
  async createSession(projectId, name, userId) {
    // Verify project ownership first
    await projectService.getProjectById(projectId, userId);
    return await sessionRepository.createSession(projectId, name);
  }

  async getSessions(projectId, userId) {
    // Verify project ownership
    await projectService.getProjectById(projectId, userId);
    return await sessionRepository.findByProjectId(projectId);
  }

  async deleteSession(sessionId, userId) {
    const session = await sessionRepository.findById(sessionId);
    if (!session) {
      throw new Error('Chat session not found');
    }

    // Verify ownership of the project it belongs to
    await projectService.getProjectById(session.project_id, userId);

    // Delete associated messages in MongoDB
    await Message.deleteMany({ session_id: sessionId });

    // Delete the session
    return await sessionRepository.deleteSession(sessionId);
  }
}

module.exports = new SessionService();
