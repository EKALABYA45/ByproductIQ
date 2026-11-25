'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Eye, EyeOff, Loader2, Sparkles } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { FormField } from '@/components/ui/FormField';
import { getDemoCredentials } from '@/src/services/authService';
import type { UserRole } from '@/src/types/domain';
import { AuthSplitShell } from './AuthSplitShell';
import styles from './AuthForms.module.scss';

export function LoginForm({ role }: { role: UserRole }) {
  const router = useRouter();
  const { user, role: currentRole, login } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user && currentRole) {
      router.replace(`/${currentRole}`);
    }
  }, [user, currentRole, router]);

  const fillDemo = () => {
    const creds = getDemoCredentials(role);
    setEmail(creds.email);
    setPassword(creds.password);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setLoading(true);
    const res = await login({ email, password, expectedRole: role });
    setLoading(false);

    if (!res.ok) {
      setError(res.error || 'Could not sign in.');
      return;
    }

    showToast(`Welcome back, ${res.user?.name}!`, 'success');
    router.push(`/${role}`);
  };

  const isSeller = role === 'seller';

  return (
    <AuthSplitShell
      role={role}
      badge={isSeller ? 'SELLER WORKSPACE' : 'BUYER WORKSPACE'}
      headline={
        isSeller
          ? 'Turn workshop leftovers into structured reuse.'
          : 'Source real material batches & test unit math.'
      }
      subcopy={
        isSeller
          ? 'Upload byproduct photos, generate AI product possibilities with safety guardrails, and review enquiries from real buyers.'
          : 'Filter local secondary stocks across 12 cities, explore upcycled ideas, and run deterministic break-even math before buying.'
      }
      highlights={
        isSeller
          ? [
              '5-step upload wizard with local draft auto-save',
              'AI possibility scan + matched registered buyers',
              'You always control pricing & phone visibility',
            ]
          : [
              'Filter 24+ demo batches by city, quantity & terms',
              '2-tab AI Ideas + plain-JS break-even calculator',
              'Unlock seller contact details & message threads',
            ]
      }
    >
      <div className={styles.cardHeader}>
        <span className="eyebrow">
          {isSeller ? 'Seller Sign In' : 'Buyer Sign In'}
        </span>
        <h2 className="display-md">
          Login as {isSeller ? 'Seller' : 'Buyer'}
        </h2>
      </div>

      <button
        type="button"
        className={`btn btn--ghost ${styles.demoBtn}`}
        onClick={fillDemo}
      >
        <Sparkles size={16} />
        Fill demo account ({isSeller ? 'seller@demo.com' : 'buyer@demo.com'})
      </button>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <FormField label="Email" htmlFor="login-email" required>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={isSeller ? 'seller@demo.com' : 'buyer@demo.com'}
          />
        </FormField>

        <FormField label="Password" htmlFor="login-password" required>
          <div className={styles.passwordWrap}>
            <input
              id="login-password"
              type={showPass ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
            />
            <button
              type="button"
              className={styles.eyeBtn}
              onClick={() => setShowPass((p) => !p)}
              aria-label={showPass ? 'Hide password' : 'Show password'}
            >
              {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </FormField>

        {error && (
          <div className={styles.errorBanner} role="alert">
            {error}
          </div>
        )}

        <button
          type="submit"
          className={`btn ${isSeller ? 'btn--primary' : 'btn--strong'}`}
          disabled={loading}
        >
          {loading ? (
            <>
              <Loader2 size={17} className={styles.spin} />
              Signing in...
            </>
          ) : (
            <>
              Continue to {isSeller ? 'Seller' : 'Buyer'} Dashboard
              <ArrowRight size={17} />
            </>
          )}
        </button>
      </form>

      <div className={styles.switchRow}>
        <span>
          New here?{' '}
          <Link href={`/register?role=${role}`} className={styles.inlineLink}>
            Register as {isSeller ? 'Seller' : 'Buyer'}
          </Link>
        </span>
        <span>
          Wrong portal?{' '}
          <Link
            href={isSeller ? '/login/buyer' : '/login/seller'}
            className={styles.inlineLink}
          >
            Login as {isSeller ? 'Buyer' : 'Seller'}
          </Link>
        </span>
      </div>
    </AuthSplitShell>
  );
}
