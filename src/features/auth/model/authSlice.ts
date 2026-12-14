import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { TokenStore } from '@/core/storage/tokenStore';
import type { LoginRequest, UpdateProfileRequest, UserDto } from '@/shared/api/contracts';
import { errorMessage } from '@/shared/lib/format';
import { sessionCleared } from '@/shared/model/session';
import type { AsyncState } from '@/shared/types/async';
import type { AuthApi } from '../api/authApi';

/** Dependencies this feature expects to be injected as the thunk `extra` argument. */
export interface AuthDeps {
  authApi: AuthApi;
  tokenStore: TokenStore;
}

export interface AuthState {
  user: UserDto | null;
  /** 'idle' until the stored session has been checked on startup. */
  session: AsyncState;
  login: AsyncState;
  profile: AsyncState;
}

const initialState: AuthState = {
  user: null,
  session: { status: 'idle', error: null },
  login: { status: 'idle', error: null },
  profile: { status: 'idle', error: null },
};

const createThunk = createAsyncThunk.withTypes<{ extra: AuthDeps; rejectValue: string }>();

export const restoreSession = createThunk('auth/restoreSession', async (_: void, { extra, rejectWithValue }) => {
  if (!extra.tokenStore.get()) return null;
  try {
    return await extra.authApi.me();
  } catch (e) {
    extra.tokenStore.clear();
    return rejectWithValue(errorMessage(e));
  }
});

export const login = createThunk('auth/login', async (req: LoginRequest, { extra, rejectWithValue }) => {
  try {
    const { token, user } = await extra.authApi.login(req);
    extra.tokenStore.set(token);
    return user;
  } catch (e) {
    return rejectWithValue(errorMessage(e));
  }
});

/** `remote: false` is used when the server already rejected the token. */
export const logout = createThunk(
  'auth/logout',
  async ({ remote = true }: { remote?: boolean } | undefined = {}, { extra, dispatch }) => {
    if (remote) await extra.authApi.logout().catch(() => undefined);
    extra.tokenStore.clear();
    dispatch(sessionCleared());
  },
);

export const updateProfile = createThunk(
  'auth/updateProfile',
  async (req: UpdateProfileRequest, { extra, rejectWithValue }) => {
    try {
      return await extra.authApi.updateProfile(req);
    } catch (e) {
      return rejectWithValue(errorMessage(e));
    }
  },
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginErrorDismissed(state) {
      state.login.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(restoreSession.pending, (s) => {
        s.session = { status: 'loading', error: null };
      })
      .addCase(restoreSession.fulfilled, (s, a) => {
        s.user = a.payload;
        s.session = { status: 'succeeded', error: null };
      })
      .addCase(restoreSession.rejected, (s, a) => {
        s.user = null;
        s.session = { status: 'failed', error: a.payload ?? null };
      })
      .addCase(login.pending, (s) => {
        s.login = { status: 'loading', error: null };
      })
      .addCase(login.fulfilled, (s, a) => {
        s.user = a.payload;
        s.login = { status: 'succeeded', error: null };
        s.session = { status: 'succeeded', error: null };
      })
      .addCase(login.rejected, (s, a) => {
        s.login = { status: 'failed', error: a.payload ?? 'Login failed' };
      })
      .addCase(updateProfile.pending, (s) => {
        s.profile = { status: 'loading', error: null };
      })
      .addCase(updateProfile.fulfilled, (s, a) => {
        s.user = a.payload;
        s.profile = { status: 'succeeded', error: null };
      })
      .addCase(updateProfile.rejected, (s, a) => {
        s.profile = { status: 'failed', error: a.payload ?? 'Update failed' };
      })
      .addCase(sessionCleared, () => ({ ...initialState, session: { status: 'succeeded', error: null } }));
  },
});

export const { loginErrorDismissed } = authSlice.actions;
export const authReducer = authSlice.reducer;

type WithAuth = { auth: AuthState };
export const selectCurrentUser = (s: WithAuth) => s.auth.user;
export const selectIsAuthenticated = (s: WithAuth) => s.auth.user !== null;
export const selectSessionStatus = (s: WithAuth) => s.auth.session.status;
export const selectLoginState = (s: WithAuth) => s.auth.login;
export const selectProfileState = (s: WithAuth) => s.auth.profile;
