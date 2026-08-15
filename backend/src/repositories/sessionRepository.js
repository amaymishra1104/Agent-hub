const { Session } = require('../config/db');

class SessionRepository {
  async createSession(projectId, name) {
    const session = await Session.create({
      project_id: projectId,
      name: name || 'New Chat Thread'
    });
    const plain = session.toObject();
    plain.id = plain._id.toString();
    if (plain.project_id) plain.project_id = plain.project_id.toString();
    return plain;
  }

  async findById(id) {
    try {
      const session = await Session.findById(id);
      if (!session) return null;
      const plain = session.toObject();
      plain.id = plain._id.toString();
      if (plain.project_id) plain.project_id = plain.project_id.toString();
      return plain;
    } catch (err) {
      return null;
    }
  }

  async findByProjectId(projectId) {
    const sessions = await Session.find({ project_id: projectId }).sort({ created_at: -1 });
    return sessions.map(s => {
      const plain = s.toObject();
      plain.id = plain._id.toString();
      if (plain.project_id) plain.project_id = plain.project_id.toString();
      return plain;
    });
  }

  async deleteSession(id) {
    const result = await Session.deleteOne({ _id: id });
    return result.deletedCount > 0;
  }
}

module.exports = new SessionRepository();
