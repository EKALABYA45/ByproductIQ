'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { MotionProvider } from '@/components/providers/MotionProvider';

export function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/';
  const isDashboard =
    pathname.startsWith('/seller') || pathname.startsWith('/buyer');
  const isAuthPage =
    pathname.startsWith('/login') || pathname.startsWith('/register');

  if (isDashboard) {
    return (
      <main id="main-content">
        <MotionProvider>{children}</MotionProvider>
      </main>
    );
  }

  return (
    <>
      <Navbar />
      <main id="main-content">
        <MotionProvider>{children}</MotionProvider>
      </main>
      {!isAuthPage && <Footer />}
    </>
  );
}
