import { createAsyncThunk, createEntityAdapter, createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { NotificationDto, NotificationKind } from '@/shared/api/contracts';
import { errorMessage } from '@/shared/lib/format';
import { createId } from '@/shared/lib/id';
import { sessionCleared } from '@/shared/model/session';
import type { AsyncState } from '@/shared/types/async';
import type { NotificationsApi } from '../api/notificationsApi';

export interface NotificationsDeps {
  notificationsApi: NotificationsApi;
}

export interface Toast {
  id: string;
  kind: NotificationKind;
  message: string;
}

const adapter = createEntityAdapter<NotificationDto>({ sortComparer: (a, b) => b.createdAt.localeCompare(a.createdAt) });

export interface NotificationsState extends ReturnType<typeof adapter.getInitialState> {
  load: AsyncState;
  toasts: Toast[];
}

const initialState: NotificationsState = adapter.getInitialState({ load: { status: 'idle', error: null }, toasts: [] });

const createThunk = createAsyncThunk.withTypes<{ extra: NotificationsDeps; rejectValue: string }>();

export const fetchNotifications = createThunk('notifications/fetch', async (_: void, { extra, rejectWithValue }) => {
  try {
    return await extra.notificationsApi.list();
  } catch (e) {
    return rejectWithValue(errorMessage(e));
  }
});

export const markNotificationRead = createThunk('notifications/markRead', async (id: string, { extra }) => {
  // locally generated notifications do not exist on the server - that is fine
  await extra.notificationsApi.markRead(id).catch(() => null);
  return id;
});

export const markAllNotificationsRead = createThunk('notifications/markAllRead', async (_: void, { extra }) => {
  await extra.notificationsApi.markAllRead().catch(() => undefined);
});

const slice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    /** Public entry point for other parts of the app (wired via listener middleware). */
    notificationPushed: {
      reducer(state, action: PayloadAction<NotificationDto>) {
        adapter.addOne(state, action.payload);
      },
      prepare(input: Pick<NotificationDto, 'kind' | 'title' | 'message' | 'link'>) {
        return { payload: { ...input, id: createId('n'), createdAt: new Date().toISOString(), read: false } };
      },
    },
    toastShown: {
      reducer(state, action: PayloadAction<Toast>) {
        state.toasts = [...state.toasts.slice(-3), action.payload];
      },
      prepare(input: Omit<Toast, 'id'>) {
        return { payload: { ...input, id: createId('t') } };
      },
    },
    toastDismissed(state, action: PayloadAction<string>) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (s) => {
        s.load = { status: 'loading', error: null };
      })
      .addCase(fetchNotifications.fulfilled, (s, a) => {
        adapter.upsertMany(s, a.payload);
        s.load = { status: 'succeeded', error: null };
      })
      .addCase(fetchNotifications.rejected, (s, a) => {
        s.load = { status: 'failed', error: a.payload ?? 'Failed to load notifications' };
      })
      // optimistic: mark as read immediately
      .addCase(markNotificationRead.pending, (s, a) => {
        adapter.updateOne(s, { id: a.meta.arg, changes: { read: true } });
      })
      .addCase(markAllNotificationsRead.pending, (s) => {
        adapter.updateMany(
          s,
          s.ids.map((id) => ({ id, changes: { read: true } })),
        );
      })
      .addCase(sessionCleared, () => initialState);
  },
});

export const { notificationPushed, toastShown, toastDismissed } = slice.actions;

/**
 * Public input of the feature: shows the notification immediately (optimistic)
 * and persists it on the server so it survives reloads.
 */
export const pushNotification = createThunk(
  'notifications/push',
  async (input: Pick<NotificationDto, 'kind' | 'title' | 'message' | 'link'>, { extra, dispatch }) => {
    const action = dispatch(notificationPushed(input));
    await extra.notificationsApi.create(action.payload).catch(() => null); // stays local if offline
    return action.payload;
  },
);

export const notificationsReducer = slice.reducer;

type WithNotifications = { notifications: NotificationsState };
const selectors = adapter.getSelectors<WithNotifications>((s) => s.notifications);
export const selectAllNotifications = selectors.selectAll;
export const selectUnreadCount = createSelector([selectAllNotifications], (all) => all.filter((n) => !n.read).length);
export const selectNotificationsLoad = (s: WithNotifications) => s.notifications.load;
export const selectToasts = (s: WithNotifications) => s.notifications.toasts;
