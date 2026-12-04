'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import { AuthSplitShell } from '@/components/auth/AuthSplitShell';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { useTheme } from '@/lib/theme/ThemeProvider';
import { FormField } from '@/components/ui/FormField';
import { CITIES, MATERIAL_CATEGORIES } from '@/src/data/materials';
import type { UserRole } from '@/src/types/domain';
import styles from '@/components/auth/AuthForms.module.scss';

const SELLER_TYPES = [
  'Individual / Household',
  'Small Business / Workshop',
  'Textile Studio',
  'Hospitality & Roastery',
  'Industrial Fabrication Unit',
];

const BUYER_TYPES = [
  'Independent Maker / Studio',
  'Student / Campus Makerspace',
  'Artisan SHG Collective',
  'Home Decor Workshop',
  'Authorised E-Waste & Metal Recycler',
];

function RegisterClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, role: currentRole, register } = useAuth();
  const { showToast } = useToast();
  const { setTheme } = useTheme();

  const initialRole: UserRole =
    searchParams.get('role') === 'buyer' ? 'buyer' : 'seller';

  const [role, setRole] = useState<UserRole>(initialRole);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Bhubaneswar');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [sellerType, setSellerType] = useState(SELLER_TYPES[0]);
  const [buyerType, setBuyerType] = useState(BUYER_TYPES[0]);
  const [interests, setInterests] = useState<string[]>(['Plastics', 'Timber & Wood']);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setTheme(role);
  }, [role, setTheme]);

  useEffect(() => {
    if (user && currentRole) {
      router.replace(`/${currentRole}`);
    }
  }, [user, currentRole, router]);

  const toggleInterest = (cat: string) => {
    setInterests((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Full name is required.';
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      next.email = 'Enter a valid email address.';
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (!phone.trim() || phoneDigits.length < 10) {
      next.phone = 'Enter a valid 10-digit phone number.';
    }
    if (!city.trim()) next.city = 'City / district is required.';
    if (password.length < 6) next.password = 'Password must be at least 6 characters.';
    if (confirmPassword !== password) {
      next.confirmPassword = 'Passwords do not match.';
    }
    if (role === 'buyer' && interests.length === 0) {
      next.interests = 'Select at least one material category interest.';
    }
    if (!acceptedTerms) {
      next.terms = 'Please accept the honesty & safety verification disclaimer.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    if (!validate()) return;

    setLoading(true);
    const res = await register({
      role,
      name,
      email,
      password,
      phone,
      city,
      sellerType: role === 'seller' ? sellerType : undefined,
      buyerType: role === 'buyer' ? buyerType : undefined,
      interests: role === 'buyer' ? interests : undefined,
    });
    setLoading(false);

    if (!res.ok) {
      setSubmitError(res.error || 'Could not create account.');
      return;
    }

    showToast('Account created! Welcome to ByproductIQ.', 'success');
    router.push(`/${role}`);
  };

  return (
    <AuthSplitShell
      role={role}
      badge={role === 'seller' ? 'JOIN AS SELLER' : 'JOIN AS BUYER'}
      headline="Create your circular workspace account."
      subcopy="Choose your role to start listing clean byproducts or evaluating local feedstock batches with deterministic break-even math."
      highlights={[
        'Local prototype stored safely in your browser',
        'Role-aware theme & recycled cursor sprites',
        'Honest AI suggestions—always verify safety & legal rules',
      ]}
    >
      <div className={styles.cardHeader}>
        <span className="eyebrow">Create Account</span>
        <h2 className="display-md">Register on ByproductIQ</h2>
      </div>

      <div className={styles.roleChooser} role="group" aria-label="Select account role">
        <button
          type="button"
          className={`${styles.roleCard} ${role === 'seller' ? styles.roleActive : ''}`}
          onClick={() => setRole('seller')}
          aria-pressed={role === 'seller'}
        >
          <strong>Seller</strong>
          <span>I have waste / byproducts</span>
        </button>
        <button
          type="button"
          className={`${styles.roleCard} ${role === 'buyer' ? styles.roleActive : ''}`}
          onClick={() => setRole('buyer')}
          aria-pressed={role === 'buyer'}
        >
          <strong>Buyer / Maker</strong>
          <span>I want to buy or make</span>
        </button>
      </div>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <FormField label="Full Name" htmlFor="reg-name" error={errors.name} required>
          <input
            id="reg-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Priya Nair"
          />
        </FormField>

        <div className={styles.twoCol}>
          <FormField label="Email" htmlFor="reg-email" error={errors.email} required>
            <input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </FormField>

          <FormField label="Phone" htmlFor="reg-phone" error={errors.phone} required>
            <input
              id="reg-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              required
            />
          </FormField>
        </div>

        <FormField label="City / District" htmlFor="reg-city" error={errors.city} required>
          <select
            id="reg-city"
            value={city}
            onChange={(e) => setCity(e.target.value)}
          >
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </FormField>

        {role === 'seller' ? (
          <FormField label="Seller Type" htmlFor="reg-seller-type" required>
            <select
              id="reg-seller-type"
              value={sellerType}
              onChange={(e) => setSellerType(e.target.value)}
            >
              {SELLER_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </FormField>
        ) : (
          <>
            <FormField label="Buyer / Maker Type" htmlFor="reg-buyer-type" required>
              <select
                id="reg-buyer-type"
                value={buyerType}
                onChange={(e) => setBuyerType(e.target.value)}
              >
                {BUYER_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              label="Material Category Interests"
              error={errors.interests}
              hint="Used for deterministic seller matching and buyer recommendations."
              required
            >
              <div className={styles.chipGrid}>
                {MATERIAL_CATEGORIES.map((cat) => {
                  const active = interests.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      className={`${styles.chip} ${active ? styles.chipActive : ''}`}
                      onClick={() => toggleInterest(cat)}
                      aria-pressed={active}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </FormField>
          </>
        )}

        <div className={styles.twoCol}>
          <FormField
            label="Password"
            htmlFor="reg-password"
            error={errors.password}
            required
          >
            <div className={styles.passwordWrap}>
              <input
                id="reg-password"
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
              />
              <button
                type="button"
                className={styles.eyeBtn}
                onClick={() => setShowPass((p) => !p)}
                aria-label={showPass ? 'Hide password' : 'Show password'}
              >
                {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </FormField>

          <FormField
            label="Confirm Password"
            htmlFor="reg-confirm"
            error={errors.confirmPassword}
            required
          >
            <input
              id="reg-confirm"
              type={showPass ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
            />
          </FormField>
        </div>

        <div>
          <label className={styles.checkboxRow}>
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
            />
            <span>
              I understand that AI ideas are suggestions (not guarantees) and I
              will verify safety, quality, and legal requirements before making
              or selling.
            </span>
          </label>
          {errors.terms && (
            <p style={{ color: 'var(--accent-pop)', fontWeight: 700, fontSize: '0.84rem', marginTop: '0.35rem' }}>
              {errors.terms}
            </p>
          )}
        </div>

        {submitError && (
          <div className={styles.errorBanner} role="alert">
            {submitError}
          </div>
        )}

        <button
          type="submit"
          className={`btn ${role === 'seller' ? 'btn--primary' : 'btn--strong'}`}
          disabled={loading}
        >
          {loading ? (
            <>
              <Loader2 size={17} className={styles.spin} />
              Creating account...
            </>
          ) : (
            <>
              Create {role === 'seller' ? 'Seller' : 'Buyer'} Account
              <ArrowRight size={17} />
            </>
          )}
        </button>
      </form>

      <div className={styles.switchRow}>
        <span>
          Already have an account?{' '}
          <Link href={`/login/${role}`} className={styles.inlineLink}>
            Login as {role === 'seller' ? 'Seller' : 'Buyer'}
          </Link>
        </span>
      </div>
    </AuthSplitShell>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="container" style={{ paddingBlock: '4rem' }}>Loading registration...</div>}>
      <RegisterClient />
    </Suspense>
  );
}
