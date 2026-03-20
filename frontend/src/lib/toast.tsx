'use client';

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { CheckCircle, XCircle, AlertTriangle, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ToastType = 'success' | 'error' | 'alert';

interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastContextType {
  toast: (message: string, type?: ToastType) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  alert: (message: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

/**
 * Step 25: Custom Notifications System
 * Built globally without third-party bloating libraries as required.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((message: string, type: ToastType = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const toastObj = {
    toast: addToast,
    success: (msg: string) => addToast(msg, 'success'),
    error: (msg: string) => addToast(msg, 'error'),
    alert: (msg: string) => addToast(msg, 'alert'),
  };

  return (
    <ToastContext.Provider value={toastObj}>
      {children}
      <div className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              "pointer-events-auto flex items-center gap-3 w-80 p-4 rounded-xl shadow-lg border text-sm font-medium transform transition-all animate-in slide-in-from-right-8",
              t.type === 'success' ? "bg-green-50 border-green-100 text-green-800" :
              t.type === 'error' ? "bg-red-50 border-red-100 text-red-800" :
              "bg-amber-50 border-amber-100 text-amber-800"
            )}
          >
            {t.type === 'success' && <CheckCircle className="w-5 h-5 text-green-500" />}
            {t.type === 'error' && <XCircle className="w-5 h-5 text-red-500" />}
            {t.type === 'alert' && <AlertTriangle className="w-5 h-5 text-amber-500" />}
            
            <span className="flex-1">{t.message}</span>
            
            <button
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              className="opacity-50 hover:opacity-100 transition-opacity"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider Context');
  return ctx;
};
