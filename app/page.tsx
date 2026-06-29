'use client';

import { useMutation } from '@tanstack/react-query';
import { useAuth, useFetchAccessToken } from 'kitcn/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  useSignInMutationOptions,
  useSignUpMutationOptions,
} from '@/lib/convex/auth-client';

const inputClass =
  'w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-primary';

export default function LoginPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();
  const fetchAccessToken = useFetchAccessToken();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [sessionError, setSessionError] = useState<string | null>(null);

  const signIn = useMutation(useSignInMutationOptions());
  const signUp = useMutation(useSignUpMutationOptions());

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace('/orgs');
    }
  }, [isAuthenticated, isLoading, router]);

  const isPending = signIn.isPending || signUp.isPending;
  const errorMessage =
    sessionError ?? signIn.error?.message ?? signUp.error?.message ?? null;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSessionError(null);
    try {
      if (mode === 'signup') {
        await signUp.mutateAsync({ email, name, password });
      } else {
        await signIn.mutateAsync({ email, password });
      }

      for (let attempt = 0; attempt < 20; attempt += 1) {
        const token = await fetchAccessToken?.({
          forceRefreshToken: attempt === 0,
        });
        if (token) {
          router.replace('/orgs');
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 150));
      }

      throw new Error('Could not establish session. Please try again.');
    } catch (err) {
      if (err instanceof Error && !signIn.error && !signUp.error) {
        setSessionError(err.message);
      }
    }
  }

  function switchMode(nextMode: 'signin' | 'signup') {
    setMode(nextMode);
    setSessionError(null);
    signIn.reset();
    signUp.reset();
  }

  return (
    <main className="flex min-h-svh items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm space-y-8">
        <div className="space-y-2 text-center">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
            Hausverwaltung
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">
            {mode === 'signup' ? 'Create your account' : 'Welcome back'}
          </h1>
          <p className="text-sm text-muted-foreground">
            {mode === 'signup'
              ? 'Sign up to set up your organization.'
              : 'Sign in to your document workspace.'}
          </p>
        </div>

        <form className="space-y-3" onSubmit={handleSubmit}>
          {mode === 'signup' ? (
            <input
              autoComplete="name"
              className={inputClass}
              onChange={(event) => setName(event.target.value)}
              placeholder="Name"
              required
              type="text"
              value={name}
            />
          ) : null}
          <input
            autoComplete="email"
            className={inputClass}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Email"
            required
            type="email"
            value={email}
          />
          <input
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            className={inputClass}
            minLength={8}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Password"
            required
            type="password"
            value={password}
          />
          <Button className="w-full" disabled={isPending} size="lg" type="submit">
            {isPending
              ? 'Working…'
              : mode === 'signup'
                ? 'Create account'
                : 'Sign in'}
          </Button>
        </form>

        <button
          className="w-full text-center text-sm text-muted-foreground underline-offset-4 hover:underline"
          onClick={() => switchMode(mode === 'signin' ? 'signup' : 'signin')}
          type="button"
        >
          {mode === 'signin'
            ? "Don't have an account? Sign up"
            : 'Already have an account? Sign in'}
        </button>

        {errorMessage ? (
          <p className="text-center text-sm text-destructive">{errorMessage}</p>
        ) : null}
      </div>
    </main>
  );
}
