/** Public API of the auth feature. Everything not exported here is private to the feature. */
export { createAuthApi, type AuthApi } from './api/authApi';
export {
  authReducer,
  restoreSession,
  login,
  logout,
  selectCurrentUser,
  selectIsAuthenticated,
  selectSessionStatus,
  type AuthDeps,
  type AuthState,
} from './model/authSlice';
export { LoginContainer } from './containers/LoginContainer';
export { ProfileContainer } from './containers/ProfileContainer';
export { UserMenu } from './containers/UserMenu';
export { RequireAuth } from './containers/RequireAuth';
