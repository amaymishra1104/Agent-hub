import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { registerUser, clearAuthError, clearSuccessMsg } from '../store/authSlice';
import { Mail, KeyRound, AlertTriangle, CheckCircle } from 'lucide-react';

export default function Register({ onNavigate }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState(null);

  const dispatch = useDispatch();
  const { loading, error, successMsg } = useSelector((state) => state.auth);

  useEffect(() => {
    dispatch(clearAuthError());
    dispatch(clearSuccessMsg());
  }, [dispatch]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError(null);

    if (password !== confirmPassword) {
      setLocalError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters long');
      return;
    }

    dispatch(registerUser({ email, password }));
  };

  return (
    <div className="auth-container">
      <div className="bg-glow"></div>
      <div className="bg-glow-alt"></div>
      
      <div className="glass-panel auth-card">
        <div className="auth-header">
          <h1 className="logo-glow">Create Account</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
            Get started with your custom agent workspace
          </p>
        </div>

        {localError && (
          <div className="alert alert-error">
            <AlertTriangle size={16} />
            <span>{localError}</span>
          </div>
        )}

        {error && (
          <div className="alert alert-error">
            <AlertTriangle size={16} />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="alert alert-success">
            <CheckCircle size={16} />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="register-email-input">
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
                  color: 'var(--text-muted)' 
                }} 
              />
              <input
                id="register-email-input"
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

          <div className="form-group">
            <label className="form-label" htmlFor="register-password-input">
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
                  color: 'var(--text-muted)' 
                }} 
              />
              <input
                id="register-password-input"
                type="password"
                className="input-glow"
                style={{ paddingLeft: '44px' }}
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '28px' }}>
            <label className="form-label" htmlFor="register-confirm-password-input">
              Confirm Password
            </label>
            <div style={{ position: 'relative' }}>
              <KeyRound 
                size={18} 
                style={{ 
                  position: 'absolute', 
                  left: '14px', 
                  top: '50%', 
                  transform: 'translateY(-50%)', 
                  color: 'var(--text-muted)' 
                }} 
              />
              <input
                id="register-confirm-password-input"
                type="password"
                className="input-glow"
                style={{ paddingLeft: '44px' }}
                placeholder="Re-type password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            disabled={loading}
          >
            {loading ? 'Creating account...' : 'Register'}
          </button>
        </form>

        <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '14px' }}>
          <span style={{ color: 'var(--text-secondary)' }}>Already have an account? </span>
          <button 
            onClick={() => onNavigate('login')}
            style={{ 
              background: 'none', 
              border: 'none', 
              color: 'var(--accent-secondary)', 
              fontWeight: 600, 
              cursor: 'pointer',
              textDecoration: 'underline' 
            }}
          >
            Sign in
          </button>
        </div>
      </div>
    </div>
  );
}
