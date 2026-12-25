import type { ReactNode } from 'react';
import { HomeHeader } from '@/components/HomeHeader';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <HomeHeader />
      <div className="flex-1">{children}</div>
    </div>
  );
}
