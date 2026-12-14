import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { selectCurrentUser, selectProfileState, updateProfile } from '../model/authSlice';
import { ProfileForm } from '../ui/ProfileForm';

export function ProfileContainer() {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const { status, error } = useAppSelector(selectProfileState);
  if (!user) return null;
  return (
    <ProfileForm
      key={user.id}
      user={user}
      saving={status === 'loading'}
      saved={status === 'succeeded'}
      error={error}
      onSave={(patch) => dispatch(updateProfile(patch))}
    />
  );
}
