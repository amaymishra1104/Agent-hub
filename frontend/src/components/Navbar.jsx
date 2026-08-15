import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../store/authSlice';
import { Bot, LogOut, LayoutDashboard } from 'lucide-react';

export default function Navbar({ onNavigate }) {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const handleLogout = () => {
    dispatch(logout());
    onNavigate('login');
  };

  return (
    <header className="navbar">
      <div className="navbar-brand" onClick={() => onNavigate('dashboard')}>
        <Bot size={28} style={{ color: 'var(--accent-primary)' }} />
        <span className="navbar-logo">Agent Hub</span>
      </div>

      <div className="navbar-user">
        <button 
          className="btn btn-secondary" 
          style={{ width: 'auto', padding: '8px 16px', display: 'flex', gap: '8px' }}
          onClick={() => onNavigate('dashboard')}
        >
          <LayoutDashboard size={16} />
          <span>Dashboard</span>
        </button>

        {user && (
          <>
            <span className="navbar-email">{user.email}</span>
            <button 
              className="btn btn-danger" 
              style={{ width: 'auto', padding: '8px 16px', display: 'flex', gap: '8px' }}
              onClick={handleLogout}
            >
              <LogOut size={16} />
              <span>Sign Out</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
}
