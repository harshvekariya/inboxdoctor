'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { Mailbox, HealthSnapshot, ApiResponse } from '@/types';
import { useQueryClient } from '@tanstack/react-query';
import { mailboxQueryKeyMap } from '@/api/common/mailbox.queryKey';
import { useToast } from '@/lib/toast';
import { AxiosResponse } from 'axios';

interface SocketContextData {
  socket: Socket | null;
  connected: boolean;
}

const SocketContext = createContext<SocketContextData>({
  socket: null,
  connected: false,
});

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SOCKET_URL) return;

    const socketInstance = io(process.env.NEXT_PUBLIC_SOCKET_URL, {
      withCredentials: true,
      reconnectionAttempts: 5,
    });

    socketInstance.on('connect', () => setConnected(true));
    socketInstance.on('disconnect', () => setConnected(false));

    // Listeners for invalidation / cache updates
    socketInstance.on('mailboxUpdated', (updatedMailbox: Mailbox) => {
      // queryClient.setQueryData<AxiosResponse<ApiResponse<Mailbox[]>>>(mailboxQueryKeyMap.mailboxes(), (old) => {
      //   if (!old?.data?.data) return undefined;
      //   return old?.data?.data?.map((m) => (m.id === updatedMailbox.id ? updatedMailbox : m));
      // });
    });

    socketInstance.on('healthUpdated', ({ mailboxId, health }: { mailboxId: string; health: HealthSnapshot }) => {
      // queryClient.setQueryData<AxiosResponse<ApiResponse<Mailbox[]>>>(mailboxQueryKeyMap.mailboxes(), (old) => {
      //   if (!old?.data?.data) return undefined;
      //   return old?.data?.data?.map((m) => (m.id === mailboxId ? { ...m, health } : m));
      // });
    });

    socketInstance.on('scheduleUpdated', () => {
      // Invalidate everything to refresh
      queryClient.invalidateQueries({ queryKey: mailboxQueryKeyMap.mailboxes() });
    });

    // STEP 6 — Socket Events for live feedback
    socketInstance.on('emailSent', ({ log }: { log: any }) => {
      success(`Email sent: ${log.subject}`);
    });

    socketInstance.on('emailFailed', ({ log }: { log: any }) => {
      toastError(`Email failed: ${log.error || 'Unknown error'}`);
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.off('emailSent');
      socketInstance.off('emailFailed');
      socketInstance.disconnect();
    };
  }, [queryClient, success, toastError]);

  return (
    <SocketContext.Provider value={{ socket, connected }}>
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => useContext(SocketContext);
