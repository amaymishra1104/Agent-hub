const projectService = require('../services/projectService');
const sessionRepository = require('../repositories/sessionRepository');
const messageRepository = require('../repositories/messageRepository');
const ragService = require('../services/ragService');
const llmService = require('../services/llmService');

class ChatController {
  async sendMessage(req, res, next) {
    try {
      const { sessionId } = req.params;
      const { message, apiKey } = req.body; // apiKey is optional settings override
      const userId = req.user.id;

      if (!message || message.trim() === '') {
        return res.status(400).json({
          success: false,
          message: 'Message content is required'
        });
      }

      // 1. Fetch the active chat session thread
      const session = await sessionRepository.findById(sessionId);
      if (!session) {
        return res.status(404).json({
          success: false,
          message: 'Chat session thread not found'
        });
      }

      // 2. Verify project ownership and fetch project settings
      const project = await projectService.getProjectById(session.project_id, userId);

      // 3. Fetch existing history for this session thread
      const history = await messageRepository.findBySessionId(session.id);

      // 4. Save User message to Database
      const userMsg = await messageRepository.createMessage(session.id, 'user', message);

      // 5. Retrieve RAG memory context based on query text
      let ragContext = '';
      try {
        ragContext = await ragService.retrieveContext(project.id, message, apiKey);
      } catch (err) {
        console.error('RAG Retrieval failed, executing chat without memory:', err.message);
      }

      // 6. Generate AI Completion
      let assistantResponseText = '';
      try {
        assistantResponseText = await llmService.getChatCompletion({
          project,
          history,
          userMessage: message,
          apiKeyOverride: apiKey,
          ragContextOverride: ragContext // Inject RAG memory context
        });
      } catch (err) {
        console.error('LLM Completion error:', err.message);
        assistantResponseText = `Error communicating with LLM service: ${err.message}. Please check your API keys or configurations.`;
      }

      // 7. Save Assistant response to Database
      const assistantMsg = await messageRepository.createMessage(session.id, 'assistant', assistantResponseText);

      res.status(201).json({
        success: true,
        data: {
          userMessage: userMsg,
          assistantMessage: assistantMsg
        }
      });
    } catch (err) {
      next(err);
    }
  }

  async getMessages(req, res, next) {
    try {
      const { sessionId } = req.params;
      const userId = req.user.id;

      // 1. Fetch the chat session thread
      const session = await sessionRepository.findById(sessionId);
      if (!session) {
        return res.status(404).json({
          success: false,
          message: 'Chat session not found'
        });
      }

      // Verify project ownership
      await projectService.getProjectById(session.project_id, userId);

      const messages = await messageRepository.findBySessionId(session.id);
      res.status(200).json({
        success: true,
        data: messages
      });
    } catch (err) {
      next(err);
    }
  }

  async clearMessages(req, res, next) {
    try {
      const { sessionId } = req.params;
      const userId = req.user.id;

      // Fetch session thread
      const session = await sessionRepository.findById(sessionId);
      if (!session) {
        return res.status(404).json({
          success: false,
          message: 'Chat session not found'
        });
      }

      // Verify project ownership
      await projectService.getProjectById(session.project_id, userId);

      await messageRepository.clearBySessionId(session.id);
      res.status(200).json({
        success: true,
        message: 'Chat session history cleared successfully'
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new ChatController();
