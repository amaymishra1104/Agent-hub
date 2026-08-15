import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../utils/api';

const initialState = {
  projects: [],
  currentProject: null,
  files: [],
  loading: false,
  fileLoading: false,
  error: null,
  fileError: null
};

export const fetchProjects = createAsyncThunk(
  'projects/fetchAll',
  async (_, thunkAPI) => {
    try {
      const data = await api.get('/projects');
      return data.data; // List of projects
    } catch (err) {
      return thunkAPI.rejectWithValue(err.message);
    }
  }
);

export const fetchProjectById = createAsyncThunk(
  'projects/fetchById',
  async (id, thunkAPI) => {
    try {
      const data = await api.get(`/projects/${id}`);
      return data.data; // Single project
    } catch (err) {
      return thunkAPI.rejectWithValue(err.message);
    }
  }
);

export const createProject = createAsyncThunk(
  'projects/create',
  async (projectData, thunkAPI) => {
    try {
      const data = await api.post('/projects', projectData);
      return data.data;
    } catch (err) {
      return thunkAPI.rejectWithValue(err.message);
    }
  }
);

export const updateProject = createAsyncThunk(
  'projects/update',
  async ({ id, projectData }, thunkAPI) => {
    try {
      const data = await api.put(`/projects/${id}`, projectData);
      return data.data;
    } catch (err) {
      return thunkAPI.rejectWithValue(err.message);
    }
  }
);

export const deleteProject = createAsyncThunk(
  'projects/delete',
  async (id, thunkAPI) => {
    try {
      await api.delete(`/projects/${id}`);
      return id;
    } catch (err) {
      return thunkAPI.rejectWithValue(err.message);
    }
  }
);

// File Attachments
export const fetchProjectFiles = createAsyncThunk(
  'projects/fetchFiles',
  async (projectId, thunkAPI) => {
    try {
      const data = await api.get(`/projects/${projectId}/files`);
      return data.data;
    } catch (err) {
      return thunkAPI.rejectWithValue(err.message);
    }
  }
);

export const uploadFileToProject = createAsyncThunk(
  'projects/uploadFile',
  async ({ projectId, file }, thunkAPI) => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      const data = await api.post(`/projects/${projectId}/files`, formData, true);
      return data.data; // The saved file object
    } catch (err) {
      return thunkAPI.rejectWithValue(err.message);
    }
  }
);

export const deleteFileFromProject = createAsyncThunk(
  'projects/deleteFile',
  async (fileId, thunkAPI) => {
    try {
      await api.delete(`/projects/files/${fileId}`);
      return fileId;
    } catch (err) {
      return thunkAPI.rejectWithValue(err.message);
    }
  }
);

const projectSlice = createSlice({
  name: 'projects',
  initialState,
  reducers: {
    clearCurrentProject: (state) => {
      state.currentProject = null;
      state.files = [];
    },
    clearProjectError: (state) => {
      state.error = null;
      state.fileError = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch All
      .addCase(fetchProjects.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProjects.fulfilled, (state, action) => {
        state.loading = false;
        state.projects = action.payload;
      })
      .addCase(fetchProjects.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Fetch By Id
      .addCase(fetchProjectById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProjectById.fulfilled, (state, action) => {
        state.loading = false;
        state.currentProject = action.payload;
      })
      .addCase(fetchProjectById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Create Project
      .addCase(createProject.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createProject.fulfilled, (state, action) => {
        state.loading = false;
        state.projects.unshift(action.payload);
      })
      .addCase(createProject.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Update Project
      .addCase(updateProject.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateProject.fulfilled, (state, action) => {
        state.loading = false;
        state.currentProject = action.payload;
        const index = state.projects.findIndex(p => p.id === action.payload.id);
        if (index !== -1) {
          state.projects[index] = action.payload;
        }
      })
      .addCase(updateProject.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Delete Project
      .addCase(deleteProject.fulfilled, (state, action) => {
        state.projects = state.projects.filter(p => p.id !== action.payload);
        if (state.currentProject && state.currentProject.id === action.payload) {
          state.currentProject = null;
          state.files = [];
        }
      })

      // Fetch Files
      .addCase(fetchProjectFiles.fulfilled, (state, action) => {
        state.files = action.payload;
      })

      // Upload File
      .addCase(uploadFileToProject.pending, (state) => {
        state.fileLoading = true;
        state.fileError = null;
      })
      .addCase(uploadFileToProject.fulfilled, (state, action) => {
        state.fileLoading = false;
        state.files.unshift(action.payload);
      })
      .addCase(uploadFileToProject.rejected, (state, action) => {
        state.fileLoading = false;
        state.fileError = action.payload;
      })

      // Delete File
      .addCase(deleteFileFromProject.fulfilled, (state, action) => {
        state.files = state.files.filter(f => f.id !== action.payload);
      });
  }
});

export const { clearCurrentProject, clearProjectError } = projectSlice.actions;
export default projectSlice.reducer;
