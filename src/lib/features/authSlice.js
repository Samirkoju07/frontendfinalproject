import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiClient from '../api';

export const registerUser = createAsyncThunk(
    'auth/registerUser',
    async (userData, { rejectWithValue }) => {
        try {
            const response = await apiClient.post('/users/studentregister', userData);
            return response.data;
        } catch (error) {
            return rejectWithValue(error.response?.data?.detail || error.message || 'Registration failed');
        }
    }
);

export const registerUseradmin = createAsyncThunk(
    'auth/registerUser',
    async (userData, { rejectWithValue }) => {
        try {
            const response = await apiClient.post('/users/register', userData);
            return response.data;
        } catch (error) {
            return rejectWithValue(error.response?.data?.detail || error.message || 'Registration failed');
        }
    }
);

export const loginUser = createAsyncThunk(
    'auth/loginUser',
    async (loginData, { rejectWithValue }) => {
        try {
            const response = await apiClient.post('/users/login', loginData);
            const { user_id, username, role, has_paid } = response.data;
            return { user_id, username, role, has_paid };
        } catch (error) {
            return rejectWithValue(error.response?.data?.detail || error.message || 'Login failed');
        }
    }
);

export const checkAuthStatus = createAsyncThunk(
    'auth/checkAuthStatus',
    async (_, { rejectWithValue }) => {
        try {
            const response = await apiClient.get('/users/me');
            const { id, username, role, has_paid } = response.data;
            return { user_id: id, username, role, has_paid };
        } catch (error) {
            if (error.response && error.response.status === 401) {
                return rejectWithValue('Not Authenticated');
            }
            return rejectWithValue(error.response?.data?.detail || error.message || 'Failed to check auth status');
        }
    }
);

export const logoutUser = createAsyncThunk(
    'auth/logoutUser',
    async (_, { rejectWithValue }) => {
        try {
            await apiClient.post('/users/logout');
            return;
        } catch (error) {
            return rejectWithValue(error.response?.data?.detail || error.message || 'Logout failed');
        }
    }
);

const initialState = {
    token: null,
    user: null,
    role: null,
    status: 'idle',
    error: null,
    isAuthCheckComplete: false,
};

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        resetAuthStatus: (state) => {
            state.status = 'idle';
            state.error = null;
        },
        updateUserPaymentStatus: (state, action) => {
            if (state.user) {
                state.user.has_paid = action.payload;
            }
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(registerUser.pending, (state) => {
                state.status = 'loading';
                state.error = null;
            })
            .addCase(registerUser.fulfilled, (state) => {
                state.status = 'succeeded';
            })
            .addCase(registerUser.rejected, (state, action) => {
                state.status = 'failed';
                state.error = action.payload;
            })
            .addCase(loginUser.pending, (state) => {
                state.status = 'loading';
                state.error = null;
            })
            .addCase(loginUser.fulfilled, (state, action) => {
                state.status = 'succeeded';
                state.user = {
                    id: action.payload.user_id,
                    username: action.payload.username,
                    has_paid: action.payload.has_paid,
                };
                state.role = action.payload.role;
                state.error = null;
            })
            .addCase(loginUser.rejected, (state, action) => {
                state.status = 'failed';
                state.error = action.payload;
                state.token = null;
                state.user = null;
                state.role = null;
            })
            .addCase(checkAuthStatus.pending, (state) => {
                state.status = 'loading';
                state.error = null;
                state.isAuthCheckComplete = false;
            })
            .addCase(checkAuthStatus.fulfilled, (state, action) => {
                state.status = 'succeeded';
                state.user = {
                    id: action.payload.user_id,
                    username: action.payload.username,
                    has_paid: action.payload.has_paid,
                };
                state.role = action.payload.role;
                state.error = null;
                state.isAuthCheckComplete = true;
            })
            .addCase(checkAuthStatus.rejected, (state, action) => {
                state.status = 'failed';
                state.error = action.payload;
                state.user = null;
                state.role = null;
                state.isAuthCheckComplete = true;
            })
            .addCase(logoutUser.pending, (state) => {
                state.status = 'loading';
                state.error = null;
            })
            .addCase(logoutUser.fulfilled, (state) => {
                state.token = null;
                state.user = null;
                state.role = null;
                state.status = 'succeeded';
                state.error = null;
            })
            .addCase(logoutUser.rejected, (state, action) => {
                state.status = 'failed';
                state.error = action.payload;
                state.token = null;
                state.user = null;
                state.role = null;
            });
    },
});

export const { resetAuthStatus, updateUserPaymentStatus } = authSlice.actions;
export default authSlice.reducer;

export const selectUser = (state) => state.auth.user;
export const selectUserId = (state) => state.auth.user?.id;
export const selectUserName = (state) => state.auth.user?.username;
export const selectUserRole = (state) => state.auth.role;
export const selectAuthStatus = (state) => state.auth.status;
export const selectAuthError = (state) => state.auth.error;
export const selectIsAuthenticated = (state) => !!state.auth.user?.id;
export const selectIsAuthCheckComplete = (state) => state.auth.isAuthCheckComplete;
export const selectUserHasPaid = (state) => state.auth.user?.has_paid ?? false;