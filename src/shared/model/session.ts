import { createAction } from '@reduxjs/toolkit';

/**
 * Cross-cutting action dispatched when the user session ends (logout / expired token).
 * Every feature slice that keeps user-specific data resets itself on it, so features
 * never need to know about each other to clean up.
 */
export const sessionCleared = createAction('session/cleared');
