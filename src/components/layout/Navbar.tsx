'use client';

import { useEffect, useState, useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { authApi, listsApi } from '@/lib/api-client';
import type { TodoList, User } from '@/lib/types';
import Button from '@/components/ui/Button';

export interface NavbarProps {}

const Navbar = () => {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState<User | null>(null);
  const [lists, setLists] = useState<TodoList[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(typeof window !== 'undefined' && window.innerWidth >= 1024);
  const [clock, setClock] = useState<string>('');

  const fetchUser = useCallback(async () => {
    try {
      const data = await authApi.me();
      setUser(data);
    } catch {
      setUser(null);
    }
  }, []);

  const fetchLists = useCallback(async () => {
    try {
      const data = await listsApi.getAll();
      setLists(data);
      setError(null);
    } catch {
      setError('Failed to load lists.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsDesktop(window.innerWidth >= 1024);
      setClock(new Date().toLocaleTimeString('en-US', { hour12: false }));
      const interval = setInterval(() => setClock(new Date().toLocaleTimeString('en-US', { hour12: false })), 1000);
      const handleResize = () => setIsDesktop(window.innerWidth >= 1024);
      window.addEventListener('resize', handleResize);
      // Fix live count desync: re-fetch lists whenever any page dispatches lists:changed
      const handleListsChanged = () => fetchLists();
      window.addEventListener('lists:changed', handleListsChanged);
      return () => {
        clearInterval(interval);
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('lists:changed', handleListsChanged);
      };
    }
  }, [fetchLists]);

  useEffect(() => {
    fetchUser();
    fetchLists();
  }, [fetchUser, fetchLists]);

  const isActive = (id: string | undefined) => pathname === `/lists/${id}` || (id === undefined && pathname === '/lists');

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Ignore logout errors; still redirect
    }
    await router.push('/login');
    router.refresh();
  };

  const handleListClick = (id: string) => {
    setMobileSheetOpen(false);
    router.push(`/lists/${id}`);
  };

  const handleAllLists = () => {
    setMobileSheetOpen(false);
    router.push('/lists');
  };

  const handleEscape = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setMobileSheetOpen(false);
    }
  };

  const subtitleFor = (list: TodoList) => (list.open_count > 0 ? `${list.open_count} OPEN ITEMS` : 'ALL COMPLETED');

  const totalOpenCount = lists.reduce((sum, l) => sum + l.open_count, 0);
  const openListCount = lists.filter((l) => l.open_count > 0).length;

  const listIcon = (listId: string) => {
    if (listId === 'all') return 'LayoutGrid';
    return 'ListTodo';
  };

  return (
    <>
      {isDesktop ? (
        <aside className='desktop-sidebar shrink-0'>
          <div className='flex flex-col w-[260px] max-h-[82vh] rounded-[28px] bg-[#111115] border border-white/10 shadow-2xl overflow-hidden'>
            {/* Command Header */}
            <div className='shrink-0 flex items-center justify-between px-6 py-5 border-b border-white/10 bg-[#111115]/50'>
              <div className='flex items-center gap-2'>
                <div className='w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-[#F59E0B] font-bold text-xs'>
                  ⌘
                </div>
                <div>
                  <h1 className='text-xs font-semibold tracking-widest text-text-primary uppercase'>OBSIDIAN</h1>
                  <p className='text-[10px] text-text-muted tabular-nums'>{clock}</p>
                </div>
              </div>
            </div>

            {/* List Navigation */}
            <nav className='flex-1 min-h-0 overflow-y-auto px-3 py-2 space-y-1 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent'>
              <a
                href='/lists'
                className={`flex items-center gap-3 px-3 py-2.5 rounded-2xl text-sm transition-colors ${
                  isActive(undefined)
                    ? 'bg-amber-500/12 text-accent-amber border border-white/5 pl-3'
                    : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
                }`}
                onClick={handleAllLists}
              >
                {isActive(undefined) && <div className='w-1 h-7 rounded-full bg-amber-500' />}
                <svg className='w-4 h-4 text-text-muted transition-colors group-hover:text-text-primary' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                  <path strokeLinecap='round' strokeLinejoin='round' strokeWidth='1.5' d='M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' />
                </svg>
                <div className='flex-1 min-w-0'>
                  <span className='block text-xs font-semibold text-text-primary truncate'>All Lists</span>
                  <span className='text-[10px] tracking-[0.12em] uppercase text-text-muted'>
                    {totalOpenCount > 0 ? `${totalOpenCount} OPEN ITEMS` : 'ALL COMPLETED'}
                  </span>
                </div>
                {totalOpenCount > 0 && (
                  <span
                    className={`inline-flex items-center justify-center min-w-[20px] h-5 rounded-full px-1.5 text-[10px] font-medium ${
                      totalOpenCount > 0
                        ? 'bg-accent-emerald-dim text-accent-emerald border border-accent-emerald/30'
                        : 'bg-bg-elevated text-text-muted border border-border-subtle'
                    }`}
                  >
                    {totalOpenCount} open
                  </span>
                )}
              </a>
              {lists.map((list) => (
                <a
                  key={list.id}
                  href={`/lists/${list.id}`}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-2xl text-sm transition-colors ${
                    isActive(list.id)
                      ? 'bg-amber-500/12 text-accent-amber border border-white/5 pl-3'
                      : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
                  }`}
                  onClick={() => handleListClick(list.id)}
                >
                  {isActive(list.id) && <div className='w-1 h-7 rounded-full bg-amber-500' />}
                  <svg className='w-4 h-4 shrink-0 text-text-muted transition-colors group-hover:text-text-primary' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                    <path strokeLinecap='round' strokeLinejoin='round' strokeWidth='1.5' d='M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4' />
                  </svg>
                  <div className='flex-1 min-w-0'>
                    <span className='block text-xs font-semibold text-text-primary truncate'>{list.name}</span>
                    <span className='text-[10px] tracking-[0.12em] uppercase text-text-muted'>
                      {subtitleFor(list)}
                    </span>
                  </div>
                  {list.open_count > 0 && (
                    <span
                      className={`inline-flex items-center justify-center min-w-[20px] h-5 rounded-full px-1.5 text-[10px] font-medium bg-accent-emerald-dim text-accent-emerald border border-accent-emerald/30`}
                    >
                      {list.open_count}
                    </span>
                  )}
                </a>
              ))}
            </nav>

            {/* Compact User Footer */}
            <div className='shrink-0 border-t border-white/10 bg-[#111115]/30 px-4 py-4'>
              <div className='flex items-center gap-3'>
                <div className='w-8 h-8 rounded-full bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-[#F59E0B] font-bold text-xs'>
                  {user ? user.email.charAt(0).toUpperCase() : 'OT'}
                </div>
                <div className='flex-1 min-w-0'>
                  <span className='block text-xs font-medium text-text-primary truncate'>{user?.email ?? 'demo@obsidian.local'}</span>
                  <span className='text-[9px] tracking-[0.12em] uppercase text-text-muted'>WORKSPACE</span>
                </div>
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  onClick={handleLogout}
                  aria-label='Log Out'
                  className='h-8 w-8 p-0 rounded-lg hover:bg-accent-danger/10 hover:text-accent-danger transition-colors'
                >
                  <svg className='w-4 h-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                    <path strokeLinecap='round' strokeLinejoin='round' strokeWidth='1.5' d='M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1' />
                  </svg>
                </Button>
              </div>
            </div>
          </div>
        </aside>
      ) : (
        <>
          <header className='fixed top-0 left-0 right-0 h-14 border-b border-border-card bg-bg-surface/95 backdrop-blur z-40 flex items-center justify-between px-4'>
            <div className='flex items-center gap-2'>
              <div className='w-6 h-6 rounded-md bg-accent-amber flex items-center justify-center text-[#060608] font-bold text-[10px]'>
                OT
              </div>
              <h1 className='text-sm font-semibold text-text-primary tracking-tight hidden sm:block'>Obsidian Todo</h1>
            </div>
            <div className='flex items-center gap-3'>
              {user ? (
                <div className='hidden sm:flex items-center gap-2 px-2 py-1 rounded-md bg-bg-elevated text-[11px] text-text-secondary'>
                  {user.email}
                </div>
              ) : (
                <div className='hidden sm:flex items-center gap-2 px-2 py-1 rounded-md bg-bg-elevated text-[11px] text-text-muted'>Signing in…</div>
              )}
              <Button variant='ghost' size='sm' onClick={handleLogout} className='hidden sm:block'>
                Log Out
              </Button>
            </div>
          </header>

          <div className='fixed inset-0 z-50 hidden' onClick={() => setMobileSheetOpen(false)}>
            <div className='absolute inset-0 bg-black/40 backdrop-blur-sm' />
          </div>

          <div className='mobile-nav-bar' onClick={() => setMobileSheetOpen(!mobileSheetOpen)}>
            <button className='flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-text-secondary'>
              Menu
            </button>
            <button
              className='flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-accent-amber'
              onClick={(e) => {
                e.stopPropagation();
                setMobileSheetOpen(false);
              }}
            >
              Lists
            </button>
          </div>

          <div
            className={`bottom-sheet ${mobileSheetOpen ? 'open' : ''}`}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleEscape}
          >
            <div className='sheet-drag-handle' />
            <div className='p-5 border-b border-border-card flex justify-between items-center'>
              <h2 className='text-sm font-semibold text-text-primary'>Lists</h2>
              <button
                className='text-text-secondary hover:text-text-primary'
                onClick={() => setMobileSheetOpen(false)}
                aria-label='Close'
              >
                <svg className='w-5 h-5' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                  <path strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' d='M6 18L18 6M6 6l12 12' />
                </svg>
              </button>
            </div>
            <nav className='p-4 space-y-2'>
              <button
                onClick={handleAllLists}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors ${
                  isActive(undefined)
                    ? 'bg-amber-500/12 text-accent-amber'
                    : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
                }`}
              >
                <div className='flex items-center gap-3'>
                  <svg className='w-4 h-4 text-text-muted transition-colors group-hover:text-text-primary' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                    <path strokeLinecap='round' strokeLinejoin='round' strokeWidth='1.5' d='M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' />
                  </svg>
                  <span className='font-medium'>All Lists</span>
                </div>
                <span
                  className={`inline-flex items-center justify-center min-w-[20px] h-5 rounded-full px-1.5 text-[10px] font-medium bg-accent-emerald-dim text-accent-emerald border border-accent-emerald/30`}
                >
                  {totalOpenCount} open
                </span>
              </button>
              {lists.map((list) => (
                <button
                  key={list.id}
                  onClick={() => handleListClick(list.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors ${
                    isActive(list.id)
                      ? 'bg-amber-500/12 text-accent-amber'
                      : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
                  }`}
                >
                  <div className='flex items-center gap-3'>
                    <svg className='w-4 h-4 shrink-0 text-text-muted transition-colors group-hover:text-text-primary' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                      <path strokeLinecap='round' strokeLinejoin='round' strokeWidth='1.5' d='M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4' />
                    </svg>
                    <span className='font-medium truncate'>{list.name}</span>
                    {list.open_count > 0 && (
                      <span
                        className={`inline-flex items-center justify-center min-w-[20px] h-5 rounded-full px-1.5 text-[10px] font-medium bg-accent-emerald-dim text-accent-emerald border border-accent-emerald/30`}
                      >
                        {list.open_count} open
                      </span>
                    )}
                  </div>
                  <span className='text-[9px] tracking-[0.12em] uppercase text-text-muted'>
                    {subtitleFor(list)}
                  </span>
                </button>
              ))}
            </nav>
            {user ? (
              <div className='p-4 border-t border-border-card'>
                <div className='flex items-center gap-2 px-2 py-2 rounded-md bg-bg-elevated text-xs text-text-secondary mb-3'>
                  <span className='w-2 h-2 rounded-full bg-accent-emerald animate-pulse'></span>
                  <span className='truncate'>{user.email}</span>
                </div>
                <Button variant='danger' size='sm' onClick={handleLogout} className='w-full'>
                  Log Out
                </Button>
              </div>
            ) : (
              <div className='p-4 border-t border-border-card text-xs text-text-muted text-center'>
                Signing in…
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
};

export default Navbar;
