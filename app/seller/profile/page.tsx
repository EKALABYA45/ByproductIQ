'use client';

import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { FormField } from '@/components/ui/FormField';
import { CITIES } from '@/src/data/materials';
import styles from '@/components/dashboard/dashboardPages.module.scss';

export default function SellerProfilePage() {
  const { user, updateUserProfile } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [city, setCity] = useState(user?.city || 'Bhubaneswar');
  const [sellerType, setSellerType] = useState(user?.sellerType || 'Small Business / Workshop');
  const [organizationName, setOrganizationName] = useState(user?.organizationName || '');
  const [showPhone, setShowPhone] = useState(Boolean(user?.showPhone ?? true));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setPhone(user.phone || '');
    setCity(user.city || 'Bhubaneswar');
    setSellerType(user.sellerType || 'Small Business / Workshop');
    setOrganizationName(user.organizationName || '');
    setShowPhone(Boolean(user.showPhone ?? true));
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await updateUserProfile({
      name: name.trim(),
      phone: phone.trim(),
      city,
      sellerType,
      organizationName: organizationName.trim(),
      showPhone,
    });
    setSaving(false);

    if (res.ok) {
      showToast('Seller profile updated.', 'success');
    } else {
      showToast(res.error || 'Could not update profile.', 'error');
    }
  };

  return (
    <>
      <div className={styles.pageHead}>
        <div className={styles.headCopy}>
          <span className="eyebrow">Account Settings</span>
          <h1 className="display-md">Seller Profile</h1>
        </div>
      </div>

      <form className={styles.panel} onSubmit={handleSubmit} style={{ maxWidth: 680 }}>
        <div className={styles.equalTwoCol}>
          <FormField label="Full Name" htmlFor="sp-name" required>
            <input
              id="sp-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </FormField>

          <FormField label="Email (Read-only)" htmlFor="sp-email">
            <input id="sp-email" value={user?.email || ''} disabled />
          </FormField>
        </div>

        <div className={styles.equalTwoCol}>
          <FormField label="Phone" htmlFor="sp-phone">
            <input
              id="sp-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </FormField>

          <FormField label="City / District" htmlFor="sp-city">
            <select
              id="sp-city"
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
          <FormField label="Seller Type" htmlFor="sp-type">
            <input
              id="sp-type"
              value={sellerType}
              onChange={(e) => setSellerType(e.target.value)}
            />
          </FormField>

          <FormField label="Workshop / Organisation" htmlFor="sp-org">
            <input
              id="sp-org"
              value={organizationName}
              onChange={(e) => setOrganizationName(e.target.value)}
            />
          </FormField>
        </div>

        <label className={styles.toggleRow}>
          <span>
            <strong>Show my phone to buyers</strong>
            <span className={styles.muted} style={{ display: 'block' }}>
              Controls whether logged-in buyers can see your phone number directly on listing detail pages.
            </span>
          </span>
          <input
            type="checkbox"
            checked={showPhone}
            onChange={(e) => setShowPhone(e.target.checked)}
          />
        </label>

        <button
          type="submit"
          className="btn btn--primary"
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
