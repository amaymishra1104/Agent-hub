const fs = require('fs');
const path = require('path');
const fileRepository = require('../repositories/fileRepository');

class LlmService {
  async getChatCompletion({ project, history, userMessage, apiKeyOverride = null, ragContextOverride = '' }) {
    // 1. Get API keys from environment or override
    const openRouterKey = apiKeyOverride || process.env.OPENROUTER_API_KEY;
    const openAiKey = apiKeyOverride || process.env.OPENAI_API_KEY;

    // 2. Fetch project files context
    let filesContext = '';
    try {
      const files = await fileRepository.findByProjectId(project.id);
      if (files && files.length > 0) {
        filesContext = '\n\nYou have access to the following documents uploaded to this project:\n';
        for (const file of files) {
          // Read content only for readable files (text, md, json, etc)
          const ext = path.extname(file.original_name).toLowerCase();
          const readableExts = ['.txt', '.md', '.json', '.js', '.ts', '.html', '.css', '.csv'];
          
          if (readableExts.includes(ext)) {
            try {
              if (fs.existsSync(file.filepath)) {
                const content = fs.readFileSync(file.filepath, 'utf8');
                const truncatedContent = content.length > 3000 ? content.slice(0, 3000) + '\n... (truncated)' : content;
                filesContext += `\n--- START OF FILE: ${file.original_name} ---\n${truncatedContent}\n--- END OF FILE: ${file.original_name} ---\n`;
              }
            } catch (err) {
              console.error(`Failed to read file ${file.original_name}:`, err.message);
            }
          } else {
            filesContext += `\n[Attached File: ${file.original_name} (${(file.file_size / 1024).toFixed(1)} KB) - Non-text binary file, content omitted]\n`;
          }
        }
      }
    } catch (err) {
      console.error('Failed to append file context:', err.message);
    }

    // 3. Construct System Message
    const systemInstruction = project.system_prompt + filesContext + ragContextOverride;

    // 4. Assemble full messages history
    const messages = [
      { role: 'system', content: systemInstruction },
      ...history.map(m => ({ role: m.role, content: m.content })),
      { role: 'user', content: userMessage }
    ];

    // 5. Try calling APIs
    if (openRouterKey) {
      try {
        return await this.callOpenRouter(openRouterKey, project.model_name, messages, project.temperature);
      } catch (err) {
        console.error('OpenRouter API call failed, trying backup or mock:', err.message);
      }
    }

    if (openAiKey) {
      try {
        return await this.callOpenAI(openAiKey, project.model_name, messages, project.temperature);
      } catch (err) {
        console.error('OpenAI API call failed, trying mock:', err.message);
      }
    }

    // 6. Mock Fallback Response if no API keys exist or if both failed
    return this.generateMockResponse(project, userMessage, filesContext);
  }

  async callOpenRouter(apiKey, model, messages, temperature) {
    const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));
    // Fallback to node-fetch or native fetch in newer node
    const fetchFn = typeof fetch === 'function' ? fetch : global.fetch;

    const backendUrl = process.env.BACKEND_URL || 'http://localhost:5000';
    const response = await fetchFn('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': backendUrl, // Required by OpenRouter
        'X-Title': 'Agent Hub'
      },
      body: JSON.stringify({
        model: model || 'google/gemma-2-9b-it:free',
        messages,
        temperature: temperature !== undefined ? temperature : 0.7
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`OpenRouter Error (${response.status}): ${errText}`);
    }

    const data = await response.json();
    if (data.choices && data.choices[0] && data.choices[0].message) {
      return data.choices[0].message.content;
    }
    throw new Error('Unexpected response format from OpenRouter');
  }

  async callOpenAI(apiKey, model, messages, temperature) {
    const fetchFn = global.fetch; // Node 18+ has global fetch

    const response = await fetchFn('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: model || 'gpt-4o-mini',
        messages,
        temperature: temperature !== undefined ? temperature : 0.7
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`OpenAI Error (${response.status}): ${errText}`);
    }

    const data = await response.json();
    if (data.choices && data.choices[0] && data.choices[0].message) {
      return data.choices[0].message.content;
    }
    throw new Error('Unexpected response format from OpenAI');
  }

  generateMockResponse(project, userMessage, filesContext) {
    const lowerMessage = userMessage.toLowerCase();
    let responseText = '';

    // Simple reactive responses based on messages
    if (lowerMessage.includes('hello') || lowerMessage.includes('hi')) {
      responseText = `Hello! I am **${project.name}**, your customized chatbot. How can I help you today?`;
    } else if (lowerMessage.includes('help') || lowerMessage.includes('what can you do')) {
      responseText = `I am configured with the system prompt:\n> *"${project.system_prompt}"*\n\nI can simulate chatbot behaviors, respond to questions, and reference files you upload to this project. How can I assist you?`;
    } else if (lowerMessage.includes('file') || lowerMessage.includes('document')) {
      if (filesContext) {
        responseText = `I see you have uploaded documents to this project! Here is a summary of the context I've loaded:\n${filesContext.slice(0, 500)}...\n\nSince we are in **Local Sandbox Mode** (no API key configured), I am simulating response analysis. Let me know what you want to extract from these files.`;
      } else {
        responseText = "You haven't uploaded any documents to this project yet. Use the upload panel to attach text or markdown files, and I'll be able to read their contents!";
      }
    } else {
      responseText = `I received your message: "${userMessage}".\n\n*(Note: You are currently running in **Local Sandbox Mode** because no OpenAI or OpenRouter API key is set in the environment or project settings. To connect a live LLM, configure an API key in the workspace settings.)*\n\nHere is how I am configured:\n- **Model**: \`${project.model_name}\`\n- **Temperature**: \`${project.temperature}\`\n- **System Prompt**: *"${project.system_prompt}"*`;
    }

    return responseText;
  }
}

module.exports = new LlmService();
