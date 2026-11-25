'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { CardSkeleton, Skeleton } from '@/components/ui/Skeleton';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import type { UserRole } from '@/src/types/domain';
import styles from './DashboardShell.module.scss';

export function DashboardShell({
  role,
  children,
}: {
  role: UserRole;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { user, role: userRole, ready } = useAuth();
  const { showToast } = useToast();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (!ready) return;

    if (!user) {
      showToast(`Please sign in as a ${role} to access that workspace.`, 'warning');
      router.replace(`/login/${role}`);
      return;
    }

    if (userRole && userRole !== role) {
      showToast(
        `You are signed in as a ${userRole}. Redirected to your ${userRole} dashboard.`,
        'info'
      );
      router.replace(`/${userRole}`);
    }
  }, [ready, user, userRole, role, router, showToast]);

  if (!ready || !user || userRole !== role) {
    return (
      <div className={styles.loadingWrap}>
        <div className={styles.loadingInner}>
          <Skeleton height={48} width={240} />
          <div className={styles.loadingGrid}>
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.shell}>
      <Sidebar
        role={role}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((p) => !p)}
      />
      <div className={styles.mainCol}>
        <Topbar />
        <div className={styles.content}>{children}</div>
      </div>
    </div>
  );
}
