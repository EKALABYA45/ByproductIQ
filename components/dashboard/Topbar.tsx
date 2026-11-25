'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, LogOut, Search, UserCircle2 } from 'lucide-react';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { getNotificationsForUser } from '@/src/services/authService';
import styles from './Topbar.module.scss';

export function Topbar() {
  const router = useRouter();
  const { user, role, logout } = useAuth();
  const { showToast } = useToast();
  const [query, setQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  const notifications = getNotificationsForUser(user);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target =
      role === 'buyer'
        ? `/buyer/browse?q=${encodeURIComponent(query.trim())}`
        : `/seller/items?q=${encodeURIComponent(query.trim())}`;
    router.push(target);
  };

  const initials = (user?.name || 'BP')
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <header className={styles.topbar}>
      <form className={styles.searchForm} onSubmit={handleSearchSubmit}>
        <Search size={17} className={styles.searchIcon} />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            role === 'buyer'
              ? 'Search materials, cities, categories...'
              : 'Search your listed items...'
          }
          aria-label="Dashboard search"
        />
      </form>

      <div className={styles.actions}>
        <ThemeSwitcher showAreaTabs={false} />

        <div className={styles.menuWrap} ref={notifRef}>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={() => {
              setNotifOpen((p) => !p);
              setProfileOpen(false);
            }}
            aria-label="Notifications"
            aria-expanded={notifOpen}
          >
            <Bell size={18} />
            {notifications.length > 0 && (
              <span className={styles.dot} aria-hidden="true" />
            )}
          </button>

          {notifOpen && (
            <div className={styles.dropdown} role="menu">
              <div className={styles.dropHeader}>
                <span className="eyebrow">Notifications</span>
                <span className={styles.demoTag}>Sample data</span>
              </div>
              {notifications.map((n) => (
                <Link
                  key={n.id}
                  href={n.href}
                  className={styles.notifItem}
                  onClick={() => setNotifOpen(false)}
                >
                  <strong>{n.title}</strong>
                  <p>{n.detail}</p>
                  <span className={styles.time}>{n.time}</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className={styles.menuWrap} ref={profileRef}>
          <button
            type="button"
            className={styles.profileBtn}
            onClick={() => {
              setProfileOpen((p) => !p);
              setNotifOpen(false);
            }}
            aria-expanded={profileOpen}
            aria-label="Profile menu"
          >
            <span className={styles.avatar}>{initials}</span>
            <span className={styles.profileName}>{user?.name || 'Account'}</span>
          </button>

          {profileOpen && (
            <div className={styles.dropdown} role="menu">
              <div className={styles.dropProfileMeta}>
                <strong>{user?.name}</strong>
                <span>{user?.email}</span>
                <span className={styles.rolePill}>{role}</span>
              </div>
              <Link
                href={role === 'seller' ? '/seller/profile' : '/buyer/profile'}
                className={styles.menuLink}
                onClick={() => setProfileOpen(false)}
              >
                <UserCircle2 size={16} />
                <span>Profile &amp; Settings</span>
              </Link>
              <button
                type="button"
                className={styles.menuLink}
                onClick={() => {
                  setProfileOpen(false);
                  logout();
                  showToast('Logged out successfully.', 'info');
                  router.push('/');
                }}
              >
                <LogOut size={16} />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
