import { useState, type FormEvent } from 'react';
import { Button, Field } from '@/shared/ui';

interface LoginFormProps {
  loading: boolean;
  error: string | null;
  onSubmit: (credentials: { email: string; password: string }) => void;
  defaultEmail?: string;
}

/** Presentational: owns only input state, reports intent through `onSubmit`. */
export function LoginForm({ loading, error, onSubmit, defaultEmail = '' }: LoginFormProps) {
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit({ email, password });
  };

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <Field label="Email" htmlFor="email">
        <input id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </Field>
      <Field label="Password" htmlFor="password">
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </Field>
      {error && (
        <p className="form__error" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" loading={loading} disabled={!email || !password}>
        Sign in
      </Button>
    </form>
  );
}
