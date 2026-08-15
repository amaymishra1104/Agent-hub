import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import ProjectWorkspace from './pages/ProjectWorkspace';

export default function App() {
  const { isAuthenticated } = useSelector((state) => state.auth);
  
  // Custom simple router state: 'login' | 'register' | 'dashboard' | 'workspace'
  const [page, setPage] = useState(() => {
    return isAuthenticated ? 'dashboard' : 'login';
  });
  
  const [selectedProjectId, setSelectedProjectId] = useState(null);

  // Sync navigation page state when authentication changes
  useEffect(() => {
    if (isAuthenticated) {
      if (page === 'login' || page === 'register') {
        setPage('dashboard');
      }
    } else {
      if (page === 'dashboard' || page === 'workspace') {
        setPage('login');
      }
    }
  }, [isAuthenticated]);

  const handleNavigate = (targetPage) => {
    setPage(targetPage);
  };

  const handleSelectProject = (projectId) => {
    setSelectedProjectId(projectId);
  };

  // Render components according to state
  switch (page) {
    case 'register':
      return <Register onNavigate={handleNavigate} />;
      
    case 'dashboard':
      return (
        <Dashboard 
          onNavigate={handleNavigate} 
          onSelectProject={handleSelectProject} 
        />
      );
      
    case 'workspace':
      return (
        <ProjectWorkspace 
          onNavigate={handleNavigate} 
          projectId={selectedProjectId} 
        />
      );

    case 'login':
    default:
      return <Login onNavigate={handleNavigate} />;
  }
}
