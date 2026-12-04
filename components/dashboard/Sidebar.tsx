'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Compass,
  Inbox,
  LayoutDashboard,
  Package,
  PlusCircle,
  UserCircle2,
} from 'lucide-react';
import type { UserRole } from '@/src/types/domain';
import styles from './Sidebar.module.scss';

export interface NavEntry {
  label: string;
  href: string;
  icon: React.ReactNode;
  matchExact?: boolean;
}

function getNavItems(role: UserRole): NavEntry[] {
  if (role === 'seller') {
    return [
      { label: 'Overview', href: '/seller', icon: <LayoutDashboard size={19} />, matchExact: true },
      { label: 'Add Item', href: '/seller/add', icon: <PlusCircle size={19} /> },
      { label: 'My Items', href: '/seller/items', icon: <Package size={19} /> },
      { label: 'Enquiries', href: '/seller/enquiries', icon: <Inbox size={19} /> },
      { label: 'Profile', href: '/seller/profile', icon: <UserCircle2 size={19} /> },
    ];
  }

  return [
    { label: 'Overview', href: '/buyer', icon: <LayoutDashboard size={19} />, matchExact: true },
    { label: 'Browse', href: '/buyer/browse', icon: <Compass size={19} /> },
    { label: 'Saved', href: '/buyer/saved', icon: <Bookmark size={19} /> },
    { label: 'Enquiries', href: '/buyer/enquiries', icon: <Inbox size={19} /> },
    { label: 'Profile', href: '/buyer/profile', icon: <UserCircle2 size={19} /> },
  ];
}

interface SidebarProps {
  role: UserRole;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export function Sidebar({ role, collapsed, onToggleCollapse }: SidebarProps) {
  const pathname = usePathname();
  const items = getNavItems(role);

  const isActive = (item: NavEntry) => {
    if (item.matchExact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  return (
    <>
      <aside className={`${styles.sidebar} ${collapsed ? styles.collapsed : ''}`}>
        <div className={styles.brandRow}>
          <Link href="/" className={styles.brandLink} aria-label="ByproductIQ Landing Page">
            <span className={styles.logoMark}>
              <Image
                src="/logo_rotating.gif"
                alt="ByproductIQ logo"
                width={38}
                height={38}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                unoptimized
              />
            </span>
            {!collapsed && (
              <span className={styles.brandText}>
                <strong>ByproductIQ</strong>
                <span className={styles.roleChip}>{role}</span>
              </span>
            )}
          </Link>

          <button
            type="button"
            className={styles.collapseBtn}
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
          </button>
        </div>

        <nav className={styles.nav} aria-label={`${role} dashboard navigation`}>
          {items.map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.navItem} ${active ? styles.active : ''}`}
                title={collapsed ? item.label : undefined}
              >
                <span className={styles.navIcon}>{item.icon}</span>
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {!collapsed && (
          <div className={styles.footerCard}>
            <span className="eyebrow">Public Site</span>
            <Link href="/" className={styles.homeLink}>
              Back to landing page &rarr;
            </Link>
          </div>
        )}
      </aside>

      {/* Mobile bottom tab bar */}
      <nav className={styles.mobileBar} aria-label={`${role} mobile navigation`}>
        {items.map((item) => {
          const active = isActive(item);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`${styles.mobileTab} ${active ? styles.mobileTabActive : ''}`}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
