# Agent Hub - Custom AI Agent Platform

A minimal, high-performance AI Agent Platform enabling multi-user registration, custom AI agent configuration, document-based context injection, and interactive chat.

## 🚀 Tech Stack
- **Frontend**: React.js, Redux Toolkit, Vanilla CSS (Glassmorphism, Dark Theme).
- **Backend**: Node.js, Express, MongoDB (Mongoose ODM).
- **State Management**: Redux Toolkit for unified Auth, Projects, and Chat slices.
- **LLM Integrations**: OpenRouter Completion API, OpenAI Chat API, and an interactive local sandbox fallback.
- **Architecture**: Separated Layered Architecture (Controllers, Services, Repositories, Config).

---

## 🛠️ Prerequisites
- **Node.js**: v18.0.0 or higher (tested on Node v22.22).
- **npm**: v9.0.0 or higher.

---

## 💻 Getting Started

### 1. Install Dependencies
You can install dependencies for both the frontend and backend in one command from the project root:
```bash
npm install
```
*(This triggers the `postinstall` hook to set up packages in both directories).*

### 2. Configure Environment Variables

#### Backend Configuration:
Create a `.env` file in the `backend/` directory (use `backend/.env.example` as a template):
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your-mongodb-atlas-or-local-uri
JWT_SECRET=your-custom-jwt-secret-key
OPENROUTER_API_KEY=your-openrouter-key-here # Optional: For live free/paid models
OPENAI_API_KEY=your-openai-key-here       # Optional: For live OpenAI models
SMTP_USER=your-email@gmail.com             # Optional: For email verification
SMTP_PASS=your-gmail-app-password
```

#### Frontend Configuration:
Create a `.env` file in the `frontend/` directory (use `frontend/.env.example` as a template):
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### 3. Run the Application in Development

You can run both servers concurrently or individually:

#### Running Concurrently (from the Root Workspace):
* Start Backend dev server: `npm run dev:backend`
* Start Frontend dev server: `npm run dev:frontend`

#### Running Individually:
* **Backend**:
  ```bash
  cd backend
  npm run dev
  ```
  *(Runs on http://localhost:5000)*
* **Frontend**:
  ```bash
  cd frontend
  npm run dev
  ```
  *(Runs on http://localhost:5173)*

Open your browser to **http://localhost:5173/**.

### 4. Build and Deploy

#### Build Frontend Assets:
```bash
npm run build
```
This builds the React static files and saves them to `frontend/dist`. 

#### Serving in Production:
When `NODE_ENV=production` is set, the Express backend automatically hosts the compiled React assets statically, meaning you only need to host the backend server to serve the entire app!

### ⚡ Vercel Deployment

This project is fully configured for a unified deployment on Vercel:

1.  **Vercel Configuration**: The root `vercel.json` maps frontend static files and routes all backend requests `/api/*` to the Express app.
2.  **Required Vercel Environment Variables**:
    *   `MONGODB_URI`: Your MongoDB Atlas URI.
    *   `JWT_SECRET`: Token signature key.
    *   `FRONTEND_URL` & `BACKEND_URL`: Set to your deployed Vercel domain (e.g. `https://agent-hub.vercel.app`).
    *   `VITE_API_BASE_URL`: Set to `/api` (this allows relative calls to the serverless function under the same domain).
    *   `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: Required to persist document uploads in serverless environments.
    *   `OPENROUTER_API_KEY` (Optional)
    *   `SMTP_USER` & `SMTP_PASS` (Optional)

---

## ⚙️ Key Features & Flow

1. **User Authentication**: Register a user. Passwords are securely hashed with `bcryptjs`. On login, a JWT is generated and stored in browser storage.
2. **Agent Config Workspace**: Click "Create Agent" on the registry dashboard. Set the name, description, custom System Instructions, Model (e.g. `google/gemma-2-9b-it:free`), and Temperature.
3. **Sandbox Sandbox fallback**: If no LLM keys are configured, the platform runs in **Local Sandbox Mode**, executing responsive simulation text generated based on your prompts. To connect live, paste your OpenRouter key into the settings sidebar or workspace inputs.
4. **Document Context Upload**: Upload `.txt`, `.md`, or `.json` files in the agent workspace. The backend reads and injects their contents directly into the LLM's system prompt context, creating a basic, instantaneous document Q&A assistant without external vector database setup.
