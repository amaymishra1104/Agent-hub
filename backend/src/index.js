require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const multer = require('multer');

// Database initialization
const db = require('./config/db');

// Controllers
const authController = require('./controllers/authController');
const projectController = require('./controllers/projectController');
const sessionController = require('./controllers/sessionController');
const chatController = require('./controllers/chatController');

// Middlewares
const { protect } = require('./middlewares/authMiddleware');
const { errorHandler } = require('./middlewares/errorMiddleware');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS
app.use(cors({
  origin: '*', // For demo compatibility, allow all origins
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const cleanName = file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, '_');
    cb(null, `${uniqueSuffix}-${cleanName}`);
  }
});
const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// Serve uploads static folder (if needed to preview/download)
app.use('/uploads', express.static(uploadDir));

// Routes

// 1. Healthcheck
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', time: new Date() });
});

// 2. Authentication Routes
app.post('/api/auth/register', authController.register);
app.post('/api/auth/login', authController.login);
app.get('/api/auth/verify', authController.verify); // Mail confirmation token callback

// 3. Projects Routes (Protected)
app.post('/api/projects', protect, projectController.createProject);
app.get('/api/projects', protect, projectController.getProjects);
app.get('/api/projects/:id', protect, projectController.getProjectById);
app.put('/api/projects/:id', protect, projectController.updateProject);
app.delete('/api/projects/:id', protect, projectController.deleteProject);

// Multi-Chat Sessions Routes (Protected)
app.post('/api/projects/:projectId/sessions', protect, sessionController.createSession);
app.get('/api/projects/:projectId/sessions', protect, sessionController.getSessions);
app.delete('/api/projects/sessions/:sessionId', protect, sessionController.deleteSession);

// File Upload endpoints (Protected)
app.post('/api/projects/:id/files', protect, upload.single('file'), projectController.uploadFile);
app.get('/api/projects/:id/files', protect, projectController.getProjectFiles);
app.delete('/api/projects/files/:fileId', protect, projectController.deleteFile);

// 4. Chat Routes (Protected - mapped to sessionId thread)
app.post('/api/chat/:sessionId', protect, chatController.sendMessage);
app.get('/api/chat/:sessionId', protect, chatController.getMessages);
app.delete('/api/chat/:sessionId', protect, chatController.clearMessages);

// Serve frontend static build in production
if (process.env.NODE_ENV === 'production') {
  const frontendBuildPath = path.join(__dirname, '../../frontend/dist');
  if (fs.existsSync(frontendBuildPath)) {
    app.use(express.static(frontendBuildPath));
    
    // Any route that doesn't match an API endpoint should serve index.html
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        return next();
      }
      const indexPath = path.join(frontendBuildPath, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        next();
      }
    });
  }
}

// Error handling middleware
app.use(errorHandler);

// Start server if not running on Vercel serverless environment
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

module.exports = app;
