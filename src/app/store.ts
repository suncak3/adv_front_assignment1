import { combineReducers, configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import { authReducer } from '@/features/auth';
import { casesReducer } from '@/features/cases';
import { evidenceReducer } from '@/features/evidence';
import { investigationReducer } from '@/features/investigation';
import { notificationsReducer } from '@/features/notifications';
import { settingsReducer } from '@/features/settings';
import { registerListeners } from './listeners';
import type { AppServices } from './services';

export const rootReducer = combineReducers({
  auth: authReducer,
  cases: casesReducer,
  evidence: evidenceReducer,
  investigation: investigationReducer,
  notifications: notificationsReducer,
  settings: settingsReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

export function setupStore(services: AppServices, preloadedState?: Partial<RootState>) {
  const listenerMiddleware = createListenerMiddleware({ extra: services });
  const store = configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefault) =>
      getDefault({ thunk: { extraArgument: services } }).prepend(listenerMiddleware.middleware),
  });
  registerListeners(listenerMiddleware.startListening.withTypes<RootState, AppDispatch, AppServices>());
  return store;
}

export type AppStore = ReturnType<typeof setupStore>;
export type AppDispatch = AppStore['dispatch'];
