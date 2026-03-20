'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, Inbox, Settings, Activity } from 'lucide-react';
import { SocketProvider } from '@/lib/SocketProvider';
import { getToken, removeToken } from '@/lib/utils';
import Link from 'next/link';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (!getToken()) {
      router.push('/login');
    }
  }, [router]);

  if (!mounted) return null;

  return (
    <SocketProvider>
      <div className="min-h-screen flex flex-col bg-gray-50/50">
        <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16">
              <div className="flex">
                <div className="flex-shrink-0 flex items-center gap-2">
                  <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-sm">
                    <Activity className="w-5 h-5" />
                  </div>
                  <span className="font-bold text-xl text-gray-900 tracking-tight">
                    InboxDoctor
                  </span>
                </div>
                <nav className="hidden sm:ml-8 sm:flex sm:space-x-8">
                  <Link href="/dashboard" className="border-blue-600 text-gray-900 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium">
                    Dashboard
                  </Link>
                  <Link href="#" className="border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium">
                    Settings
                  </Link>
                </nav>
              </div>
              <div className="flex items-center gap-4">
                <button
                  onClick={removeToken}
                  className="inline-flex items-center gap-2 px-3 py-1.5 border border-transparent text-sm font-medium rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Sign out
                </button>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>
      </div>
    </SocketProvider>
  );
}
