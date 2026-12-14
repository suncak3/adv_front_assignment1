import { useState, type FormEvent } from 'react';
import type { UpdateProfileRequest, UserDto } from '@/shared/api/contracts';
import { humanize } from '@/shared/lib/format';
import { Button, Field } from '@/shared/ui';

interface ProfileFormProps {
  user: UserDto;
  saving: boolean;
  error: string | null;
  saved: boolean;
  onSave: (patch: UpdateProfileRequest) => void;
}

export function ProfileForm({ user, saving, error, saved, onSave }: ProfileFormProps) {
  const [form, setForm] = useState({ fullName: user.fullName, title: user.title, organization: user.organization });
  const dirty = form.fullName !== user.fullName || form.title !== user.title || form.organization !== user.organization;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSave(form);
  };

  return (
    <form className="form form--wide" onSubmit={submit}>
      <div className="profile-head">
        <div className="avatar avatar--lg" aria-hidden>
          {user.fullName
            .split(' ')
            .map((p) => p[0])
            .join('')
            .slice(0, 2)}
        </div>
        <div>
          <strong>{user.email}</strong>
          <p className="muted">Role: {humanize(user.role)}</p>
        </div>
      </div>
      <Field label="Full name" htmlFor="fullName">
        <input id="fullName" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
      </Field>
      <Field label="Job title" htmlFor="title">
        <input id="title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      </Field>
      <Field label="Organization" htmlFor="organization">
        <input id="organization" value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} />
      </Field>
      {error && <p className="form__error">{error}</p>}
      {saved && !dirty && <p className="form__success">Profile saved.</p>}
      <div className="form__actions">
        <Button type="submit" loading={saving} disabled={!dirty}>
          Save changes
        </Button>
      </div>
    </form>
  );
}
