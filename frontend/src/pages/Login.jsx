import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { loginUser, clearAuthError } from '../store/authSlice';
import { KeyRound, Mail, AlertTriangle, CheckCircle } from 'lucide-react';

export default function Login({ onNavigate }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [successMessage, setSuccessMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  
  const dispatch = useDispatch();
  const { loading, error, isAuthenticated } = useSelector((state) => state.auth);

  useEffect(() => {
    dispatch(clearAuthError());

    // Parse URL query parameters
    const params = new URLSearchParams(window.location.search);
    const verified = params.get('verified');
    const urlError = params.get('error');

    if (verified === 'true') {
      setSuccessMessage('Email verified successfully! You can now log in.');
      // Clean query parameters from URL
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (urlError) {
      setErrorMessage(decodeURIComponent(urlError));
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [dispatch]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email || !password) return;
    setSuccessMessage(null);
    setErrorMessage(null);
    dispatch(loginUser({ email, password }));
  };

  return (
    <div className="auth-container">
      <div className="bg-glow"></div>
      <div className="bg-glow-alt"></div>
      
      <div className="glass-panel auth-card">
        <div className="auth-header">
          <h1 className="logo-glow">Agent Hub</h1>
          <p style={{ color: 'var(--colors-muted)', fontSize: '14px' }}>
            Sign in to manage your AI agents
          </p>
        </div>

        {successMessage && (
          <div className="alert alert-success">
            <CheckCircle size={16} />
            <span>{successMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="alert alert-error">
            <AlertTriangle size={16} />
            <span>{errorMessage}</span>
          </div>
        )}

        {error && (
          <div className="alert alert-error">
            <AlertTriangle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="email-input">
              Email Address
            </label>
            <div style={{ position: 'relative' }}>
              <Mail 
                size={18} 
                style={{ 
                  position: 'absolute', 
                  left: '14px', 
                  top: '50%', 
                  transform: 'translateY(-50%)', 
                  color: 'var(--colors-muted)' 
                }} 
              />
              <input
                id="email-input"
                type="email"
                className="input-glow"
                style={{ paddingLeft: '44px' }}
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '28px' }}>
            <label className="form-label" htmlFor="password-input">
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <KeyRound 
                size={18} 
                style={{ 
                  position: 'absolute', 
                  left: '14px', 
                  top: '50%', 
                  transform: 'translateY(-50%)', 
                  color: 'var(--colors-muted)' 
                }} 
              />
              <input
                id="password-input"
                type="password"
                className="input-glow"
                style={{ paddingLeft: '44px' }}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '14px' }}>
          <span style={{ color: 'var(--colors-muted)' }}>Don't have an account? </span>
          <button 
            onClick={() => onNavigate('register')}
            style={{ 
              background: 'none', 
              border: 'none', 
              color: 'var(--colors-primary)', 
              fontWeight: 600, 
              cursor: 'pointer',
              textDecoration: 'underline' 
            }}
          >
            Create account
          </button>
        </div>
      </div>
    </div>
  );
}
