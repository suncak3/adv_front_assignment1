import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { useClickOutside } from '@/shared/hooks';
import { logout, selectCurrentUser } from '../model/authSlice';

export function UserMenu() {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, close, open);
  if (!user) return null;
  const initials = user.fullName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2);

  return (
    <div className="dropdown" ref={ref}>
      <button type="button" className="user-chip" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="avatar">{initials}</span>
        <span className="user-chip__name">{user.fullName}</span>
      </button>
      {open && (
        <div className="dropdown__menu" role="menu">
          <div className="dropdown__header">
            <strong>{user.fullName}</strong>
            <span className="muted">{user.title}</span>
          </div>
          <Link role="menuitem" to="/profile" className="dropdown__item" onClick={close}>
            Profile
          </Link>
          <Link role="menuitem" to="/settings" className="dropdown__item" onClick={close}>
            Settings
          </Link>
          <button role="menuitem" type="button" className="dropdown__item" onClick={() => dispatch(logout())}>
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
