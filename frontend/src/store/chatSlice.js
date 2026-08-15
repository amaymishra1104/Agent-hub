import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../utils/api';

const initialState = {
  sessions: [],
  activeSessionId: null,
  messages: [],
  loading: false,
  sending: false,
  sessionsLoading: false,
  error: null
};

// Fetch Sessions for Project
export const fetchSessions = createAsyncThunk(
  'chat/fetchSessions',
  async (projectId, thunkAPI) => {
    try {
      const data = await api.get(`/projects/${projectId}/sessions`);
      return data.data; // List of sessions
    } catch (err) {
      return thunkAPI.rejectWithValue(err.message);
    }
  }
);

// Create Session Thread
export const createSession = createAsyncThunk(
  'chat/createSession',
  async ({ projectId, name }, thunkAPI) => {
    try {
      const data = await api.post(`/projects/${projectId}/sessions`, { name });
      return data.data; // Created session
    } catch (err) {
      return thunkAPI.rejectWithValue(err.message);
    }
  }
);

// Delete Session Thread
export const deleteSession = createAsyncThunk(
  'chat/deleteSession',
  async (sessionId, thunkAPI) => {
    try {
      await api.delete(`/projects/sessions/${sessionId}`);
      return sessionId;
    } catch (err) {
      return thunkAPI.rejectWithValue(err.message);
    }
  }
);

// Fetch Messages in Session
export const fetchMessages = createAsyncThunk(
  'chat/fetchMessages',
  async (sessionId, thunkAPI) => {
    try {
      const data = await api.get(`/chat/${sessionId}`);
      return data.data; // List of messages
    } catch (err) {
      return thunkAPI.rejectWithValue(err.message);
    }
  }
);

// Send Message to Session
export const sendMessage = createAsyncThunk(
  'chat/sendMessage',
  async ({ sessionId, message, apiKey }, thunkAPI) => {
    try {
      const data = await api.post(`/chat/${sessionId}`, { message, apiKey });
      return data.data; // { userMessage, assistantMessage }
    } catch (err) {
      return thunkAPI.rejectWithValue(err.message);
    }
  }
);

// Clear Session Messages
export const clearMessages = createAsyncThunk(
  'chat/clearMessages',
  async (sessionId, thunkAPI) => {
    try {
      await api.delete(`/chat/${sessionId}`);
      return sessionId;
    } catch (err) {
      return thunkAPI.rejectWithValue(err.message);
    }
  }
);

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setActiveSessionId: (state, action) => {
      state.activeSessionId = action.payload;
      state.messages = []; // Clear current messages on switch
      state.error = null;
    },
    clearChatState: (state) => {
      state.sessions = [];
      state.activeSessionId = null;
      state.messages = [];
      state.error = null;
      state.loading = false;
      state.sending = false;
      state.sessionsLoading = false;
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch Sessions
      .addCase(fetchSessions.pending, (state) => {
        state.sessionsLoading = true;
        state.error = null;
      })
      .addCase(fetchSessions.fulfilled, (state, action) => {
        state.sessionsLoading = false;
        state.sessions = action.payload;
        // Auto select first session if none selected
        if (action.payload.length > 0 && !state.activeSessionId) {
          state.activeSessionId = action.payload[0].id;
        }
      })
      .addCase(fetchSessions.rejected, (state, action) => {
        state.sessionsLoading = false;
        state.error = action.payload;
      })

      // Create Session
      .addCase(createSession.fulfilled, (state, action) => {
        state.sessions.unshift(action.payload);
        state.activeSessionId = action.payload.id;
        state.messages = [];
      })

      // Delete Session
      .addCase(deleteSession.fulfilled, (state, action) => {
        state.sessions = state.sessions.filter(s => s.id !== action.payload);
        if (state.activeSessionId === action.payload) {
          state.activeSessionId = state.sessions.length > 0 ? state.sessions[0].id : null;
          state.messages = [];
        }
      })

      // Fetch Messages
      .addCase(fetchMessages.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        state.loading = false;
        state.messages = action.payload;
      })
      .addCase(fetchMessages.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Send Message
      .addCase(sendMessage.pending, (state) => {
        state.sending = true;
        state.error = null;
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        state.sending = false;
        state.messages.push(action.payload.userMessage);
        state.messages.push(action.payload.assistantMessage);
      })
      .addCase(sendMessage.rejected, (state, action) => {
        state.sending = false;
        state.error = action.payload;
      })

      // Clear Messages
      .addCase(clearMessages.fulfilled, (state) => {
        state.messages = [];
      });
  }
});

export const { setActiveSessionId, clearChatState } = chatSlice.actions;
export default chatSlice.reducer;
