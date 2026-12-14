import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { login, selectLoginState } from '../model/authSlice';
import { LoginForm } from '../ui/LoginForm';

/** Container: connects the presentational LoginForm to the store. */
export function LoginContainer() {
  const dispatch = useAppDispatch();
  const { status, error } = useAppSelector(selectLoginState);
  return (
    <LoginForm
      defaultEmail="investigator@evidentia.dev"
      loading={status === 'loading'}
      error={error}
      onSubmit={(credentials) => dispatch(login(credentials))}
    />
  );
}
