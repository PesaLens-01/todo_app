import Navbar from '@/components/layout/Navbar';

export default function AppShellLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className='min-h-screen w-full flex items-stretch gap-6 px-6 py-5'>
      <aside className='sticky top-0 h-[calc(100vh-2.5rem)] flex items-center shrink-0'>
        <Navbar />
      </aside>
      <main className='flex-1 min-w-0 w-full flex flex-col py-4'>
        <div className='w-full min-h-full'>{children}</div>
      </main>
    </div>
  );
}
