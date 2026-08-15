const mongoose = require('mongoose');
const dns = require('dns');

const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/chatbot-platform';

// Force use of public DNS servers if connecting to a MongoDB Atlas SRV cluster 
// to prevent querySrv ECONNREFUSED/DNS resolution issues on some local networks.
if (mongoUri.startsWith('mongodb+srv')) {
  try {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  } catch (err) {
    console.warn('Warning: Could not set custom DNS servers for MongoDB connection:', err.message);
  }
}

mongoose.connect(mongoUri)
  .then(() => console.log('Successfully connected to MongoDB at:', mongoUri))
  .catch((err) => {
    console.error('Error connecting to MongoDB:', err.message);
    process.exit(1);
  });

// User Schema
const UserSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password_hash: {
    type: String,
    required: true
  },
  is_verified: {
    type: Boolean,
    default: false
  },
  verification_token: {
    type: String
  },
  created_at: {
    type: Date,
    default: Date.now
  }
});

// Project Schema
const ProjectSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  system_prompt: {
    type: String,
    default: 'You are a helpful AI assistant.'
  },
  model_name: {
    type: String,
    default: 'google/gemma-2-9b-it:free'
  },
  temperature: {
    type: Number,
    default: 0.7
  },
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  created_at: {
    type: Date,
    default: Date.now
  }
});

// Session Schema (Multi-Chat Threads)
const SessionSchema = new mongoose.Schema({
  name: {
    type: String,
    default: 'New Chat Thread'
  },
  project_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  created_at: {
    type: Date,
    default: Date.now
  }
});

// Message Schema (Linked to Session instead of Project)
const MessageSchema = new mongoose.Schema({
  session_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Session',
    required: true
  },
  role: {
    type: String,
    required: true,
    enum: ['user', 'assistant', 'system']
  },
  content: {
    type: String,
    required: true
  },
  created_at: {
    type: Date,
    default: Date.now
  }
});

// File Schema
const FileSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: true
  },
  original_name: {
    type: String,
    required: true
  },
  filepath: {
    type: String,
    required: true
  },
  file_size: {
    type: Number,
    required: true
  },
  mime_type: {
    type: String,
    required: true
  },
  project_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  created_at: {
    type: Date,
    default: Date.now
  }
});

// Chunk Schema (RAG Document Memory Chunks)
const ChunkSchema = new mongoose.Schema({
  project_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  file_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'File',
    required: true
  },
  text: {
    type: String,
    required: true
  },
  embedding: {
    type: [Number], // OpenAI Embedding (1536 float elements) or custom weights vector
    default: []
  },
  created_at: {
    type: Date,
    default: Date.now
  }
});

const User = mongoose.model('User', UserSchema);
const Project = mongoose.model('Project', ProjectSchema);
const Session = mongoose.model('Session', SessionSchema);
const Message = mongoose.model('Message', MessageSchema);
const File = mongoose.model('File', FileSchema);
const Chunk = mongoose.model('Chunk', ChunkSchema);

module.exports = {
  mongoose,
  User,
  Project,
  Session,
  Message,
  File,
  Chunk
};
