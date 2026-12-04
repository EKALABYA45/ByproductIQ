'use client';

import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { FormField } from '@/components/ui/FormField';
import { CITIES, MATERIAL_CATEGORIES } from '@/src/data/materials';
import styles from '@/components/dashboard/dashboardPages.module.scss';

export default function BuyerProfilePage() {
  const { user, updateUserProfile } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [city, setCity] = useState(user?.city || 'Bhubaneswar');
  const [buyerType, setBuyerType] = useState(user?.buyerType || 'Independent Maker / Studio');
  const [organizationName, setOrganizationName] = useState(user?.organizationName || '');
  const [interests, setInterests] = useState<string[]>(user?.interests || []);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setPhone(user.phone || '');
    setCity(user.city || 'Bhubaneswar');
    setBuyerType(user.buyerType || 'Independent Maker / Studio');
    setOrganizationName(user.organizationName || '');
    setInterests(Array.isArray(user.interests) ? user.interests : []);
  }, [user]);

  const toggleInterest = (cat: string) => {
    setInterests((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await updateUserProfile({
      name: name.trim(),
      phone: phone.trim(),
      city,
      buyerType,
      organizationName: organizationName.trim(),
      interests,
    });
    setSaving(false);

    if (res.ok) {
      showToast('Buyer profile & interests updated.', 'success');
    } else {
      showToast(res.error || 'Could not update profile.', 'error');
    }
  };

  return (
    <>
      <div className={styles.pageHead}>
        <div className={styles.headCopy}>
          <span className="eyebrow">Account Settings</span>
          <h1 className="display-md">Buyer Profile &amp; Material Interests</h1>
        </div>
      </div>

      <form className={styles.panel} onSubmit={handleSubmit} style={{ maxWidth: 740 }}>
        <div className={styles.equalTwoCol}>
          <FormField label="Full Name" htmlFor="bp-name" required>
            <input
              id="bp-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </FormField>

          <FormField label="Email (Read-only)" htmlFor="bp-email">
            <input id="bp-email" value={user?.email || ''} disabled />
          </FormField>
        </div>

        <div className={styles.equalTwoCol}>
          <FormField label="Phone" htmlFor="bp-phone">
            <input
              id="bp-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </FormField>

          <FormField label="City / District" htmlFor="bp-city">
            <select
              id="bp-city"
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
        </div>

        <div className={styles.equalTwoCol}>
          <FormField label="Buyer / Maker Type" htmlFor="bp-type">
            <input
              id="bp-type"
              value={buyerType}
              onChange={(e) => setBuyerType(e.target.value)}
            />
          </FormField>

          <FormField label="Studio / Organisation" htmlFor="bp-org">
            <input
              id="bp-org"
              value={organizationName}
              onChange={(e) => setOrganizationName(e.target.value)}
            />
          </FormField>
        </div>

        <FormField
          label="Material Category Interests"
          hint="Drives seller matching and your Overview recommendations."
        >
          <div className={styles.suggestionChips}>
            {Array.from(new Set([...interests, ...MATERIAL_CATEGORIES])).map((cat) => {
              const active = interests.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleInterest(cat)}
                  className={styles.suggestionChip}
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent)',
                          color: 'var(--accent-ink)',
                          boxShadow: '2px 2px 0 var(--border)',
                        }
                      : undefined
                  }
                  aria-pressed={active}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </FormField>

        <button
          type="submit"
          className="btn btn--strong"
          disabled={saving}
          style={{ alignSelf: 'flex-start' }}
        >
          <Save size={16} />
          {saving ? 'Saving...' : 'Save profile'}
        </button>
      </form>
    </>
  );
}
