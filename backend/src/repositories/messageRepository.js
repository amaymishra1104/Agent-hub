const { Message } = require('../config/db');

class MessageRepository {
  async createMessage(sessionId, role, content) {
    const message = await Message.create({
      session_id: sessionId,
      role,
      content
    });
    const plain = message.toObject();
    plain.id = plain._id.toString();
    if (plain.session_id) plain.session_id = plain.session_id.toString();
    return plain;
  }

  async findBySessionId(sessionId) {
    const messages = await Message.find({ session_id: sessionId }).sort({ created_at: 1 });
    return messages.map(m => {
      const plain = m.toObject();
      plain.id = plain._id.toString();
      if (plain.session_id) plain.session_id = plain.session_id.toString();
      return plain;
    });
  }

  async clearBySessionId(sessionId) {
    const result = await Message.deleteMany({ session_id: sessionId });
    return result.deletedCount;
  }
}

module.exports = new MessageRepository();
