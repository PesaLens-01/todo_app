import Navbar from '@/components/layout/Navbar';

export default function AppShellLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className='min-h-dvh'>
      <a
        href='#main'
        className='sr-only rounded-full bg-ink px-4 py-2 text-paper focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50'
      >
        Skip to content
      </a>
      <Navbar />
      <main id='main' tabIndex={-1} className='mx-auto focus:outline-none w-full max-w-2xl px-5 pb-24 pt-8 sm:pt-12'>{children}</main>
    </div>
  );
}
