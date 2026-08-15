# Agent Hub Architecture & Design Document

This document outlines the technical design, database schemas, security strategies, and layered architecture of the Agent Hub Platform.

---

## 🏗️ Layered Architecture Design

The platform uses a **Layered Architecture (Separation of Concerns)** to ensure code maintainability, testability, and clean extensibility:

```text
               +-----------------------------------+
               |       React.js Frontend App       |
               | (Pages, Slices, Components, CSS)  |
               +-----------------+-----------------+
                                 |  HTTP (JWT)
                                 v
               +-----------------+-----------------+
               |          Express Router           |
               |      (Routes & Auth Middleware)    |
               +-----------------+-----------------+
                                 |
                                 v
               +-----------------+-----------------+
               |        Controllers Layer          |
               | (Parses request parameters & DTOs)|
               +-----------------+-----------------+
                                 |
                                 v
               +-----------------+-----------------+
               |          Services Layer           |
               | (Core logic, LLM, password hash)  |
               +-----------------+-----------------+
                                 |
                                 v
               +-----------------+-----------------+
               |      Mongoose Models Layer        |
               |      (Database Collections)       |
               +-----------------+-----------------+
                                 |
                                 v
               +-----------------+-----------------+
               |       MongoDB Database            |
               +-----------------------------------+
```

### 1. Data Access / Models Layer
Mongoose schemas (`User`, `Project`, `Session`, `Message`, `File`, `Chunk`) are defined in `backend/src/config/db.js` using Mongoose, providing an object data modeling (ODM) wrapper for MongoDB.

### 2. Service Layer
Contains core business workflows. For example:
- `authService`: Handles registration constraints, compares bcrypt hashes, and signs JWT tokens.
- `llmService`: Checks environment variables, reads textual file attachments from disk, injects their content as context buffers, compiles histories, and interfaces with OpenAI/OpenRouter APIs (or fires a mock sandbox runner).

### 3. Controller Layer
Coordinates HTTP mechanics (status codes, JSON serialization, multer file parsing) and delegates computational tasks to services.

### 4. Router Layer
Exposes REST endpoints. It applies the `protect` middleware to routes requiring active sessions.

---

## 🗄️ Database Schema (MongoDB / Mongoose ODM)

We use **MongoDB** via Mongoose to provide robust, scalable document-based storage.

### 1. `User` Schema
Stores user registration profiles and verification tokens.
- `email` (String, unique, lowercase, required)
- `password_hash` (String, required)
- `is_verified` (Boolean, default: false)
- `verification_token` (String)
- `created_at` (Date, default: Date.now)

### 2. `Project` Schema
Represents customized chatbot agents.
- `name` (String, required)
- `description` (String)
- `system_prompt` (String, default: "You are a helpful AI assistant.")
- `model_name` (String, default: "google/gemma-2-9b-it:free")
- `temperature` (Number, default: 0.7)
- `user_id` (ObjectId, ref: 'User', required)
- `created_at` (Date, default: Date.now)

### 3. `Session` Schema
Maintains multi-chat conversation threads.
- `name` (String, default: "New Chat Thread")
- `project_id` (ObjectId, ref: 'Project', required)
- `created_at` (Date, default: Date.now)

### 4. `Message` Schema
Maintains chat history mapped to individual sessions.
- `session_id` (ObjectId, ref: 'Session', required)
- `role` (String, enum: ['user', 'assistant', 'system'], required)
- `content` (String, required)
- `created_at` (Date, default: Date.now)

### 5. `File` Schema
Tracks uploaded text attachments.
- `filename` (String, required) -- Cleaned randomized disk file name
- `original_name` (String, required) -- Client file name
- `filepath` (String, required) -- Path to storage location
- `file_size` (Number, required)
- `mime_type` (String, required)
- `project_id` (ObjectId, ref: 'Project', required)
- `created_at` (Date, default: Date.now)

### 6. `Chunk` Schema
Tracks documents chunk text and embeddings (for RAG context queries).
- `project_id` (ObjectId, ref: 'Project', required)
- `file_id` (ObjectId, ref: 'File', required)
- `text` (String, required)
- `embedding` (Array of Numbers)
- `created_at` (Date, default: Date.now)

---

## 🔒 Security Flow
1. **Password Hashing**: User passwords are encrypted on register using `bcryptjs` with 10 salt rounds.
2. **Stateless Authorization**: On login, a JWT containing `{ id, email }` is signed.
3. **Protected Middleware**: The server intercepts requests to `/api/projects/*` and `/api/chat/*`, reading the `Authorization: Bearer <token>` header to prevent unauthorized access.
4. **Ownership Verification**: Before reading/updating/deleting projects or uploading files, services verify that the requesting user's ID matches `project.user_id`.

---

## 💻 Frontend State Management (Redux Toolkit)
The React client uses three slices for clear state tracking:
1. `authSlice`: Stores active `user`, `token`, and `isAuthenticated` status. It persists JWTs in `localStorage` to keep users authenticated.
2. `projectSlice`: Manages projects registry states and file arrays.
3. `chatSlice`: Tracks message listings, sending statuses, and clears conversations.

---

## 🎨 UI Style Redesign & Responsive Layout (Cal.com inspired)

### 1. Cal.com Design Integration (`DESIGN.md`)
- **Canvas Base**: Layouts default to a clean, minimal white theme (`#ffffff`).
- **Primary Actions**: Buttons and text utilize near-black styling (`#111111`) for a professional SaaS feel.
- **Card Radii Hierarchy**: Inputs and primary CTAs use `8px` (`rounded.md`), while cards holding content default to `12px` (`rounded.lg`).
- **Typography**: Inter-based text with specific weights and spacing profiles.

### 2. Mobile Responsive Layout Toggles
- **`nav-pill-group` Switcher**: Below `< 768px` viewport widths, a top sticky switcher is rendered to navigate between the chat workspace and setting/files panels.
- **Conditional Panels Visibility**: Utilizes custom CSS rules (`.mobile-hidden`) to toggle either the settings sidebar or the chat area. This prevents content stacking, ensuring the text message input field remains positioned at the bottom of the viewport at all times.
- **Touch Elements**: Touch targets conform to a minimum height of `40px` for optimal usability on touch screens.
