import React from 'react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';

export const instant = false;

export default function BuyerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardShell role="buyer">{children}</DashboardShell>;
}
