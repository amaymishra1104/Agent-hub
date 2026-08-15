import React, { useEffect, useState, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  fetchProjectById, 
  updateProject, 
  fetchProjectFiles, 
  uploadFileToProject, 
  deleteFileFromProject 
} from '../store/projectSlice';
import { 
  fetchSessions,
  createSession,
  deleteSession,
  setActiveSessionId,
  fetchMessages, 
  sendMessage, 
  clearMessages 
} from '../store/chatSlice';
import { 
  ArrowLeft, Bot, Sliders, Upload, Trash2, Send, FileText, 
  Sparkles, Key, RotateCcw, AlertTriangle, CheckCircle, Plus, MessageSquare 
} from 'lucide-react';
import Navbar from '../components/Navbar';

export default function ProjectWorkspace({ onNavigate, projectId }) {
  const dispatch = useDispatch();
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Redux state
  const { currentProject, files, fileLoading, error: projectError, fileError } = useSelector((state) => state.projects);
  const { 
    sessions, 
    activeSessionId, 
    messages, 
    loading: chatLoading, 
    sending: chatSending, 
    sessionsLoading,
    error: chatError 
  } = useSelector((state) => state.chat);

  // Local config form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [modelName, setModelName] = useState('');
  const [temperature, setTemperature] = useState(0.7);
  const [configSuccess, setConfigSuccess] = useState(false);

  // Custom API key override state
  const [customApiKey, setCustomApiKey] = useState(() => localStorage.getItem('custom_api_key') || '');

  // User input message state
  const [inputMessage, setInputMessage] = useState('');

  // Mobile active layout tab: 'chat' | 'settings'
  const [activeMobileTab, setActiveMobileTab] = useState('chat');

  // 1. Load project data, files, and chat sessions on mount/id change
  useEffect(() => {
    if (projectId) {
      dispatch(fetchProjectById(projectId));
      dispatch(fetchProjectFiles(projectId));
      dispatch(fetchSessions(projectId));
    }
  }, [dispatch, projectId]);

  // 2. Fetch messages whenever the active session thread changes
  useEffect(() => {
    if (activeSessionId) {
      dispatch(fetchMessages(activeSessionId));
    }
  }, [dispatch, activeSessionId]);

  // 3. Initialize local form values when project loads
  useEffect(() => {
    if (currentProject) {
      setName(currentProject.name);
      setDescription(currentProject.description || '');
      setSystemPrompt(currentProject.system_prompt || '');
      setModelName(currentProject.model_name || '');
      setTemperature(currentProject.temperature !== undefined ? currentProject.temperature : 0.7);
    }
  }, [currentProject]);

  // 4. Scroll chat to bottom on new messages
  useEffect(() => {
    scrollToBottom();
  }, [messages, chatSending]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleUpdateConfig = (e) => {
    e.preventDefault();
    setConfigSuccess(false);
    dispatch(updateProject({
      id: projectId,
      projectData: {
        name,
        description,
        systemPrompt,
        modelName,
        temperature: Number(temperature)
      }
    })).unwrap().then(() => {
      setConfigSuccess(true);
      setTimeout(() => setConfigSuccess(false), 3000);
    });
  };

  const handleSaveApiKey = (e) => {
    e.preventDefault();
    localStorage.setItem('custom_api_key', customApiKey);
    alert('API Key updated successfully (saved locally in your browser).');
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    dispatch(uploadFileToProject({ projectId, file }));
  };

  const handleDeleteFile = (fileId) => {
    if (window.confirm('Delete this file? It will be removed from the agent\'s context.')) {
      dispatch(deleteFileFromProject(fileId));
    }
  };

  const handleCreateSession = () => {
    const threadName = prompt('Enter a name for this conversation thread:', `Chat Session ${sessions.length + 1}`);
    if (threadName === null) return; // cancel
    const finalName = threadName.trim() || `Chat Session ${sessions.length + 1}`;
    dispatch(createSession({ projectId, name: finalName }));
  };

  const handleDeleteSession = (e, sessionId) => {
    e.stopPropagation(); // Prevent setting active
    if (window.confirm('Delete this conversation thread and all its history?')) {
      dispatch(deleteSession(sessionId));
    }
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputMessage.trim() || chatSending || !activeSessionId) return;

    const messageContent = inputMessage;
    setInputMessage(''); // optimistic clear
    dispatch(sendMessage({
      sessionId: activeSessionId,
      message: messageContent,
      apiKey: customApiKey || undefined
    }));
  };

  const handleClearHistory = () => {
    if (!activeSessionId) return;
    if (window.confirm('Are you sure you want to clear this conversation history?')) {
      dispatch(clearMessages(activeSessionId));
    }
  };

  if (!currentProject) {
    return (
      <div className="dashboard-layout">
        <Navbar onNavigate={onNavigate} />
        <div style={{ textAlign: 'center', padding: '100px 0', color: 'var(--colors-muted)' }}>
          <p>Loading agent workspace...</p>
        </div>
      </div>
    );
  }

  const activeSession = sessions.find(s => s.id === activeSessionId);

  return (
    <div className="dashboard-layout" style={{ height: '100vh', overflow: 'hidden' }}>
      <Navbar onNavigate={onNavigate} />

      <div className="mobile-tab-switcher">
        <div className="nav-pill-group">
          <button 
            type="button" 
            className={`nav-pill-item ${activeMobileTab === 'chat' ? 'active' : ''}`}
            onClick={() => setActiveMobileTab('chat')}
          >
            Chat Workspace
          </button>
          <button 
            type="button" 
            className={`nav-pill-item ${activeMobileTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveMobileTab('settings')}
          >
            Settings & Files
          </button>
        </div>
      </div>

      <div className="workspace-layout">
        {/* Left Side: Agent Config, Sessions, & Files */}
        <aside className={`workspace-sidebar ${activeMobileTab !== 'settings' ? 'mobile-hidden' : ''}`}>
          {/* Back button */}
          <button 
            className="btn btn-secondary" 
            style={{ width: 'auto', alignSelf: 'flex-start', padding: '8px 12px', display: 'flex', gap: '6px', fontSize: '13px' }}
            onClick={() => onNavigate('dashboard')}
          >
            <ArrowLeft size={14} />
            <span>All Agents</span>
          </button>

          {/* Sessions Section */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <h3 className="section-title" style={{ marginBottom: 0 }}>Conversations</h3>
              <button 
                className="btn btn-secondary" 
                style={{ width: 'auto', height: '24px', padding: '0 8px', fontSize: '11px', display: 'flex', gap: '4px' }}
                onClick={handleCreateSession}
              >
                <Plus size={12} />
                <span>New</span>
              </button>
            </div>

            <div className="glass-panel" style={{ padding: '8px', border: '1px solid var(--colors-hairline)', display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '180px', overflowY: 'auto' }}>
              {sessionsLoading ? (
                <p style={{ fontSize: '12px', color: 'var(--colors-muted)', textAlign: 'center', padding: '8px 0' }}>Loading threads...</p>
              ) : sessions.length > 0 ? (
                sessions.map(s => (
                  <div 
                    key={s.id}
                    className={`nav-pill-item`}
                    style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'center', 
                      padding: '8px 12px', 
                      borderRadius: 'var(--rounded-md)',
                      cursor: 'pointer',
                      fontSize: '13px',
                      backgroundColor: activeSessionId === s.id ? 'var(--colors-surface-strong)' : 'transparent',
                      color: activeSessionId === s.id ? 'var(--colors-ink)' : 'var(--colors-body)',
                      fontWeight: activeSessionId === s.id ? '600' : '400'
                    }}
                    onClick={() => dispatch(setActiveSessionId(s.id))}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      <MessageSquare size={14} style={{ flexShrink: 0 }} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.name}</span>
                    </div>
                    <button 
                      className="file-delete-btn" 
                      onClick={(e) => handleDeleteSession(e, s.id)}
                      style={{ padding: '2px', color: 'var(--colors-muted)' }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))
              ) : (
                <p style={{ fontSize: '12px', color: 'var(--colors-muted)', textAlign: 'center', padding: '12px 0' }}>
                  No active threads. Click + New.
                </p>
              )}
            </div>
          </div>

          {/* Config form */}
          <div>
            <h3 className="section-title">Agent Settings</h3>
            <form onSubmit={handleUpdateConfig} className="glass-panel" style={{ padding: '16px', border: '1px solid var(--colors-hairline)' }}>
              {configSuccess && (
                <div className="alert alert-success" style={{ padding: '8px 12px', marginBottom: '14px', fontSize: '13px' }}>
                  <CheckCircle size={14} />
                  <span>Settings updated!</span>
                </div>
              )}
              
              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label" htmlFor="agent-workspace-name" style={{ fontSize: '12px' }}>Agent Name</label>
                <input 
                  id="agent-workspace-name"
                  type="text" 
                  className="input-glow" 
                  style={{ padding: '8px 12px', fontSize: '14px' }}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label" htmlFor="agent-workspace-prompt" style={{ fontSize: '12px' }}>System Instructions</label>
                <textarea 
                  id="agent-workspace-prompt"
                  className="input-glow" 
                  rows="3"
                  style={{ padding: '8px 12px', fontSize: '13px', resize: 'vertical' }}
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                />
              </div>

              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label" htmlFor="agent-workspace-model" style={{ fontSize: '12px' }}>LLM Engine</label>
                <select 
                  id="agent-workspace-model"
                  className="input-glow select-glow"
                  style={{ padding: '8px 12px', fontSize: '13px' }}
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                >
                  <option value="google/gemma-2-9b-it:free">google/gemma-2-9b-it:free</option>
                  <option value="meta-llama/llama-3-8b-instruct:free">meta-llama/llama-3-8b-instruct:free</option>
                  <option value="openai/gpt-4o-mini">gpt-4o-mini</option>
                  <option value="openai/gpt-4o">gpt-4o</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <label className="form-label" htmlFor="agent-workspace-temp" style={{ fontSize: '12px', marginBottom: 0 }}>Temperature</label>
                  <span style={{ fontSize: '12px', color: 'var(--colors-primary)', fontWeight: 600 }}>{temperature}</span>
                </div>
                <input 
                  id="agent-workspace-temp"
                  type="range" 
                  min="0" 
                  max="1" 
                  step="0.1" 
                  style={{ width: '100%', accentColor: 'var(--colors-primary)', cursor: 'pointer' }}
                  value={temperature}
                  onChange={(e) => setTemperature(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ padding: '10px 16px', fontSize: '13px' }}>
                Save Settings
              </button>
            </form>
          </div>

          {/* Custom API Key input */}
          <div>
            <h3 className="section-title">API Key (Optional)</h3>
            <form onSubmit={handleSaveApiKey} className="glass-panel" style={{ padding: '16px', border: '1px solid var(--colors-hairline)' }}>
              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label" htmlFor="agent-workspace-key" style={{ fontSize: '12px' }}>Provide OpenRouter/OpenAI Key</label>
                <div style={{ position: 'relative' }}>
                  <Key 
                    size={14} 
                    style={{ 
                      position: 'absolute', 
                      left: '10px', 
                      top: '50%', 
                      transform: 'translateY(-50%)', 
                      color: 'var(--colors-muted)' 
                    }} 
                  />
                  <input 
                    id="agent-workspace-key"
                    type="password" 
                    className="input-glow" 
                    placeholder="sk-or-v1-..."
                    style={{ padding: '8px 12px 8px 32px', fontSize: '13px' }}
                    value={customApiKey}
                    onChange={(e) => setCustomApiKey(e.target.value)}
                  />
                </div>
              </div>
              <button type="submit" className="btn btn-secondary" style={{ padding: '10px 16px', fontSize: '13px' }}>
                Update Key
              </button>
            </form>
          </div>

          {/* File Attachments */}
          <div>
            <h3 className="section-title">RAG Context Documents</h3>
            <div className="glass-panel" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {fileError && (
                <div className="alert alert-error" style={{ padding: '8px 12px', fontSize: '12px', marginBottom: 0 }}>
                  <AlertTriangle size={12} />
                  <span>{fileError}</span>
                </div>
              )}
              
              {/* Upload Drop Zone */}
              <div 
                className="file-upload-zone"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={20} style={{ color: 'var(--colors-muted)', marginBottom: '8px' }} />
                <p style={{ fontSize: '12px', color: 'var(--colors-ink)', fontWeight: 500 }}>
                  {fileLoading ? 'Uploading...' : 'Click to Upload Document'}
                </p>
                <p style={{ fontSize: '10px', color: 'var(--colors-muted)', marginTop: '4px' }}>
                  Splits text into RAG chunks automatically
                </p>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileUpload} 
                  style={{ display: 'none' }}
                  accept=".txt,.md,.json,.js,.ts,.html,.css,.csv"
                />
              </div>

              {/* Files list */}
              {files.length > 0 ? (
                <div className="file-list">
                  {files.map(file => (
                    <div key={file.id} className="file-item">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <FileText size={16} style={{ color: 'var(--colors-primary)' }} />
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <span className="file-item-name">{file.original_name}</span>
                          <span className="file-item-size">{(file.file_size / 1024).toFixed(1)} KB</span>
                        </div>
                      </div>
                      <button 
                        className="file-delete-btn" 
                        onClick={() => handleDeleteFile(file.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ fontSize: '12px', color: 'var(--colors-muted)', textAlign: 'center', padding: '10px 0' }}>
                  No context files uploaded.
                </p>
              )}
            </div>
          </div>
        </aside>

        {/* Right Side: Chat panel */}
        <section className={`workspace-chat ${activeMobileTab !== 'chat' ? 'mobile-hidden' : ''}`}>
          {activeSessionId ? (
            <>
              <div className="chat-header">
                <div className="chat-agent-info">
                  <div className="agent-avatar">
                    {currentProject.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h2 style={{ fontSize: '16px', fontWeight: 600 }}>{currentProject.name}</h2>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                      <span className="badge badge-purple" style={{ padding: '2px 8px', fontSize: '10px' }}>
                        {activeSession ? activeSession.name : 'Active Thread'}
                      </span>
                      {customApiKey ? (
                        <span className="badge" style={{ padding: '2px 8px', fontSize: '10px', color: 'var(--colors-success)', borderColor: 'rgba(16,185,129,0.2)', background: 'rgba(16,185,129,0.05)' }}>
                          API Key Configured
                        </span>
                      ) : (
                        <span className="badge" style={{ padding: '2px 8px', fontSize: '10px', color: 'var(--colors-warning)', borderColor: 'rgba(245,158,11,0.2)', background: 'rgba(245,158,11,0.05)' }}>
                          Local Sandbox Mode
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button 
                  className="btn btn-secondary" 
                  style={{ width: 'auto', padding: '8px 12px', display: 'flex', gap: '6px', fontSize: '13px' }}
                  onClick={handleClearHistory}
                  title="Clear Conversation"
                >
                  <RotateCcw size={14} />
                  <span>Clear Chat</span>
                </button>
              </div>

              {/* Messages History */}
              <div className="chat-history">
                {chatLoading ? (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: 'var(--colors-muted)' }}>
                    <p>Loading messages...</p>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="empty-state" style={{ height: '100%', justifyContent: 'center', border: 'none', background: 'transparent' }}>
                    <div className="empty-state-icon">
                      <Bot size={28} />
                    </div>
                    <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '6px' }}>Start the Conversation</h3>
                    <p style={{ color: 'var(--colors-muted)', fontSize: '13px', maxWidth: '340px' }}>
                      Say hello in thread <strong>"{activeSession?.name}"</strong> to initiate chatting. RAG search retrieves relevant chunks automatically.
                    </p>
                  </div>
                ) : (
                  messages.map((msg, i) => (
                    <div 
                      key={msg.id || i} 
                      className={`chat-message ${msg.role === 'user' ? 'message-user' : 'message-assistant'}`}
                    >
                      <div className="message-bubble">
                        {msg.content.split('\n').map((paragraph, index) => (
                          <p key={index}>{paragraph}</p>
                        ))}
                      </div>
                    </div>
                  ))
                )}

                {/* Thinking dot indicator when sending */}
                {chatSending && (
                  <div className="chat-message message-assistant">
                    <div className="message-bubble" style={{ display: 'flex', alignItems: 'center', padding: '10px 14px' }}>
                      <div className="typing-indicator">
                        <div className="typing-dot"></div>
                        <div className="typing-dot"></div>
                        <div className="typing-dot"></div>
                      </div>
                    </div>
                  </div>
                )}

                {chatError && (
                  <div className="alert alert-error" style={{ marginTop: '16px' }}>
                    <AlertTriangle size={14} />
                    <span>{chatError}</span>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Chat text inputs */}
              <div className="chat-input-area">
                <form onSubmit={handleSendMessage} className="chat-input-container">
                  <input 
                    type="text" 
                    className="input-glow chat-input" 
                    placeholder={`Message ${currentProject.name}...`}
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    disabled={chatSending}
                  />
                  <button 
                    type="submit" 
                    className="btn btn-primary" 
                    style={{ width: 'auto', padding: '12px' }}
                    disabled={!inputMessage.trim() || chatSending}
                  >
                    <Send size={16} />
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="empty-state" style={{ height: '100%', justifyContent: 'center', border: 'none', background: 'transparent' }}>
              <div className="empty-state-icon" style={{ width: '64px', height: '64px' }}>
                <MessageSquare size={32} />
              </div>
              <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '8px' }}>No Active Thread</h2>
              <p style={{ color: 'var(--colors-muted)', fontSize: '14px', maxWidth: '380px', marginBottom: '20px', lineHeight: 1.5 }}>
                Select an existing conversation thread from the sidebar list, or create a brand new thread to start chatting with <strong>{currentProject.name}</strong>.
              </p>
              <button 
                className="btn btn-primary" 
                style={{ width: 'auto' }}
                onClick={handleCreateSession}
              >
                <Plus size={16} />
                <span>Start New Chat Thread</span>
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
