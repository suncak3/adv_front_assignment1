import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { errorMessage } from '@/shared/lib/format';
import type { AsyncState } from '@/shared/types/async';
import type { SettingsApi } from '../api/settingsApi';

export type ThemePreference = 'light' | 'dark' | 'system';

export interface UserPreferences {
  theme: ThemePreference;
  notifyOnRunFinished: boolean;
  notifyOnEvidenceChange: boolean;
  showToasts: boolean;
  /** Developer options - forwarded to the mock transport by the app layer. */
  network: { latencyMs: number; errorRate: number };
}

export interface SettingsState {
  preferences: UserPreferences;
  reset: AsyncState;
}

export const defaultPreferences: UserPreferences = {
  theme: 'system',
  notifyOnRunFinished: true,
  notifyOnEvidenceChange: true,
  showToasts: true,
  network: { latencyMs: 450, errorRate: 0 },
};

export interface SettingsDeps {
  settingsApi: SettingsApi;
}

const createThunk = createAsyncThunk.withTypes<{ extra: SettingsDeps; rejectValue: string }>();

export const resetDemoData = createThunk('settings/resetDemoData', async (_: void, { extra, rejectWithValue }) => {
  try {
    await extra.settingsApi.resetDemoData();
  } catch (e) {
    return rejectWithValue(errorMessage(e));
  }
});

/** Builds the initial state from persisted preferences (merged over defaults for forward compatibility). */
export const createSettingsState = (persisted?: Partial<UserPreferences> | null): SettingsState => ({
  preferences: {
    ...defaultPreferences,
    ...persisted,
    network: { ...defaultPreferences.network, ...persisted?.network },
  },
  reset: { status: 'idle', error: null },
});

const slice = createSlice({
  name: 'settings',
  initialState: createSettingsState(),
  reducers: {
    preferencesChanged(state, action: PayloadAction<Partial<Omit<UserPreferences, 'network'>>>) {
      Object.assign(state.preferences, action.payload);
    },
    networkChanged(state, action: PayloadAction<Partial<UserPreferences['network']>>) {
      Object.assign(state.preferences.network, action.payload);
    },
    preferencesRestored(state) {
      state.preferences = defaultPreferences;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(resetDemoData.pending, (s) => {
        s.reset = { status: 'loading', error: null };
      })
      .addCase(resetDemoData.fulfilled, (s) => {
        s.reset = { status: 'succeeded', error: null };
      })
      .addCase(resetDemoData.rejected, (s, a) => {
        s.reset = { status: 'failed', error: a.payload ?? 'Reset failed' };
      });
  },
});

export const { preferencesChanged, networkChanged, preferencesRestored } = slice.actions;
export const settingsReducer = slice.reducer;

type WithSettings = { settings: SettingsState };
export const selectPreferences = (s: WithSettings) => s.settings.preferences;
export const selectTheme = (s: WithSettings) => s.settings.preferences.theme;
export const selectResetState = (s: WithSettings) => s.settings.reset;
