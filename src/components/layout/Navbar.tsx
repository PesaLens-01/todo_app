'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authApi } from '@/lib/api-client';
import type { User } from '@/lib/types';
import ThemeToggle from '@/components/ui/ThemeToggle';

const Navbar = () => {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    authApi
      .me()
      .then(setUser)
      .catch(() => setUser(null));
  }, []);

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Still leave the page even if the request fails.
    }
    router.push('/login');
    router.refresh();
  };

  return (
    <header className='sticky top-0 z-40 border-b border-rule/70 bg-paper/80 backdrop-blur'>
      <div className='mx-auto flex h-14 w-full max-w-2xl items-center justify-between px-5'>
        <Link href='/lists' className='font-serif text-2xl italic tracking-tight'>
          todo<span className='text-accent'>.</span>
        </Link>
        <nav aria-label='Account' className='flex items-center gap-3 text-sm text-ink-soft'>
          <ThemeToggle />
          {user && <span className='hidden max-w-[16rem] truncate sm:inline'>{user.email}</span>}
          <button
            type='button'
            onClick={handleLogout}
            className='min-h-11 rounded-full border border-rule bg-card px-4 transition hover:border-ink hover:text-ink'
          >
            Log out
          </button>
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
