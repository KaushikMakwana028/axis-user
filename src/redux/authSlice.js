import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import authService from '../services/authService';

const TOKEN_KEY = 'axis_auth_token';
const USER_KEY = 'axis_auth_user';

function readStoredAuth() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const rawUser = localStorage.getItem(USER_KEY);
    const user = rawUser ? JSON.parse(rawUser) : null;
    return { token: token || null, user };
  } catch (e) {
    return { token: null, user: null };
  }
}

function saveStoredAuth(token, user) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);

    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_KEY);
  } catch (e) {
    // ignore storage errors
  }
}

export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await authService.login(credentials);
      if (response && response.status && response.data) {
        saveStoredAuth(response.data.token, response.data.user);
        return response.data;
      }
      return rejectWithValue(response?.message || 'Login failed');
    } catch (error) {
      return rejectWithValue(error.message || 'Login failed');
    }
  }
);

export const registerUser = createAsyncThunk(
  'auth/registerUser',
  async (payload, { rejectWithValue }) => {
    try {
      const response = await authService.register(payload);
      if (response && response.status && response.data) {
        saveStoredAuth(response.data.token, response.data.user);
        return response.data;
      }
      return rejectWithValue(response?.message || 'Registration failed');
    } catch (error) {
      return rejectWithValue(error.message || 'Registration failed');
    }
  }
);

export const fetchCurrentUser = createAsyncThunk(
  'auth/fetchCurrentUser',
  async (_, { rejectWithValue }) => {
    try {
      const response = await authService.getProfile();
      if (response && response.status && response.data) {
        try {
          localStorage.setItem(USER_KEY, JSON.stringify(response.data));
        } catch (e) {
          // ignore
        }
        return response.data;
      }
      return rejectWithValue(response?.message || 'Session expired');
    } catch (error) {
      saveStoredAuth(null, null);
      return rejectWithValue(error.message || 'Session expired');
    }
  }
);

const stored = readStoredAuth();

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: stored.user,
    token: stored.token,
    loading: false,
    error: null,
    authModalMode: null, // 'login' | 'register' | null
  },
  reducers: {
    openAuthModal: (state, action) => {
      state.authModalMode = action.payload === 'register' ? 'register' : 'login';
      state.error = null;
    },
    closeAuthModal: (state) => {
      state.authModalMode = null;
      state.error = null;
    },
    clearAuthError: (state) => {
      state.error = null;
    },
    logoutUser: (state) => {
      state.user = null;
      state.token = null;
      state.error = null;
      saveStoredAuth(null, null);
    },
    setUserCredits: (state, action) => {
      if (state.user && typeof action.payload === 'number') {
        state.user = { ...state.user, credits: action.payload };
        try {
          localStorage.setItem(USER_KEY, JSON.stringify(state.user));
        } catch (e) {
          // ignore
        }
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
        state.authModalMode = null;
        state.error = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Invalid email or password';
      })
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
        state.authModalMode = null;
        state.error = null;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Could not create account';
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.user = action.payload;
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.user = null;
        state.token = null;
      });
  },
});

export const {
  openAuthModal,
  closeAuthModal,
  clearAuthError,
  logoutUser,
  setUserCredits,
} = authSlice.actions;

export default authSlice.reducer;
