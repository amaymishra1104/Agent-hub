import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchProjects, createProject, deleteProject } from '../store/projectSlice';
import { Plus, Bot, ChevronRight, Sliders, Trash2, X, MessageSquare, AlertTriangle } from 'lucide-react';
import Navbar from '../components/Navbar';

export default function Dashboard({ onNavigate, onSelectProject }) {
  const dispatch = useDispatch();
  const { projects, loading, error } = useSelector((state) => state.projects);
  const { isAuthenticated } = useSelector((state) => state.auth);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('You are a helpful AI assistant.');
  const [modelName, setModelName] = useState('google/gemma-2-9b-it:free');
  const [temperature, setTemperature] = useState(0.7);

  useEffect(() => {
    if (isAuthenticated) {
      dispatch(fetchProjects());
    }
  }, [dispatch, isAuthenticated]);

  const handleCreateProject = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    dispatch(createProject({
      name,
      description,
      systemPrompt,
      modelName,
      temperature: Number(temperature)
    })).unwrap().then(() => {
      // Clear form & close modal
      setName('');
      setDescription('');
      setSystemPrompt('You are a helpful AI assistant.');
      setModelName('google/gemma-2-9b-it:free');
      setTemperature(0.7);
      setIsModalOpen(false);
    });
  };

  const handleDeleteProject = (e, id) => {
    e.stopPropagation(); // Stop navigation trigger
    if (window.confirm('Are you sure you want to delete this agent? This will delete all its chat history.')) {
      dispatch(deleteProject(id));
    }
  };

  const handleCardClick = (id) => {
    onSelectProject(id);
    onNavigate('workspace');
  };

  return (
    <div className="dashboard-layout">
      <Navbar onNavigate={onNavigate} />
      
      <div className="bg-glow"></div>
      <div className="bg-glow-alt"></div>

      <main className="dashboard-main">
        <div className="dashboard-header">
          <div className="dashboard-title">
            <h1>Agent Registry</h1>
            <p>Select an agent to begin chatting or configure their prompt context.</p>
          </div>
          
          <button 
            className="btn btn-primary" 
            style={{ width: 'auto', display: 'flex', gap: '8px' }}
            onClick={() => setIsModalOpen(true)}
          >
            <Plus size={18} />
            <span>Create Agent</span>
          </button>
        </div>

        {error && (
          <div className="alert alert-error">
            <AlertTriangle size={16} />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '80px 0', color: 'var(--text-secondary)' }}>
            <div className="typing-indicator" style={{ justifyContent: 'center', marginBottom: '16px' }}>
              <div className="typing-dot"></div>
              <div className="typing-dot"></div>
              <div className="typing-dot"></div>
            </div>
            <p>Loading registry...</p>
          </div>
        ) : projects.length === 0 ? (
          <div className="glass-panel empty-state">
            <div className="empty-state-icon">
              <Bot size={32} />
            </div>
            <h2 style={{ marginBottom: '10px', fontSize: '20px', fontWeight: 600 }}>No Agents Configured</h2>
            <p style={{ color: 'var(--text-secondary)', maxWidth: '440px', marginBottom: '24px', fontSize: '14px', lineHeight: 1.6 }}>
              Get started by creating your first AI chatbot agent. You can custom tailor their system prompt instruction and select LLM endpoints.
            </p>
            <button 
              className="btn btn-primary" 
              style={{ width: 'auto' }}
              onClick={() => setIsModalOpen(true)}
            >
              <Plus size={18} />
              <span>Create Agent</span>
            </button>
          </div>
        ) : (
          <div className="project-grid">
            {projects.map((project) => (
              <div 
                key={project.id} 
                className="glass-panel project-card"
                onClick={() => handleCardClick(project.id)}
              >
                <div className="project-card-header">
                  <div className="project-card-title">{project.name}</div>
                  <button 
                    className="file-delete-btn" 
                    title="Delete Agent"
                    onClick={(e) => handleDeleteProject(e, project.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                
                <div className="project-card-desc">
                  {project.description || 'No description provided.'}
                </div>

                <div className="project-card-footer">
                  <span className="badge badge-purple">{project.model_name.split('/')[1] || project.model_name}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 500, color: 'var(--text-secondary)' }}>
                    <span>Launch Workspace</span>
                    <ChevronRight size={14} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Create Project Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content">
            <div className="modal-header">
              <h2 style={{ fontSize: '20px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Bot size={22} style={{ color: 'var(--accent-primary)' }} />
                <span>Configure New Agent</span>
              </h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateProject}>
              <div className="form-group">
                <label className="form-label" htmlFor="agent-name-input">Agent Name</label>
                <input 
                  id="agent-name-input"
                  type="text" 
                  className="input-glow" 
                  placeholder="e.g. Sales Copilot"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="agent-desc-input">Description</label>
                <input 
                  id="agent-desc-input"
                  type="text" 
                  className="input-glow" 
                  placeholder="What is this agent's purpose?"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="agent-prompt-input">System Prompt (Instructions)</label>
                <textarea 
                  id="agent-prompt-input"
                  className="input-glow" 
                  rows="3"
                  placeholder="Configure how the agent behaves..."
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  style={{ resize: 'vertical', minHeight: '80px', fontFamily: 'inherit' }}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="agent-model-input">LLM Engine Model</label>
                <select 
                  id="agent-model-input"
                  className="input-glow select-glow"
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                >
                  <option value="google/gemma-2-9b-it:free">google/gemma-2-9b-it:free (OpenRouter)</option>
                  <option value="meta-llama/llama-3-8b-instruct:free">meta-llama/llama-3-8b-instruct:free (OpenRouter)</option>
                  <option value="openai/gpt-4o-mini">gpt-4o-mini (OpenRouter/OpenAI)</option>
                  <option value="openai/gpt-4o">gpt-4o (OpenRouter/OpenAI)</option>
                </select>
              </div>

              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <label className="form-label" htmlFor="agent-temp-input" style={{ marginBottom: 0 }}>Temperature</label>
                  <span style={{ fontSize: '13px', color: 'var(--accent-secondary)', fontWeight: 600 }}>{temperature}</span>
                </div>
                <input 
                  id="agent-temp-input"
                  type="range" 
                  min="0" 
                  max="1" 
                  step="0.1" 
                  style={{ width: '100%', accentColor: 'var(--accent-primary)', cursor: 'pointer' }}
                  value={temperature}
                  onChange={(e) => setTemperature(e.target.value)}
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" style={{ width: 'auto' }} onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ width: 'auto' }}>
                  Create Agent
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
