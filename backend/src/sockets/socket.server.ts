import { Server as SocketIOServer } from 'socket.io';
import { Mailbox, HealthSnapshot } from '../models/mailbox.model';

let ioInstance: SocketIOServer | null = null;

export function initSockets(io: SocketIOServer): void {
  ioInstance = io;

  io.on('connection', (socket) => {
    console.log(`Client connected: ${socket.id}`);

    socket.on('disconnect', () => {
      console.log(`Client disconnected: ${socket.id}`);
    });
  });
}

export function getIO(): SocketIOServer {
  if (!ioInstance) {
    throw new Error('Socket.IO completely uninitialized');
  }
  return ioInstance;
}

// ─── Emitting Events ──────────────────────────────────────────────────────────

export function emitMailboxUpdated(mailbox: Mailbox): void {
  if (!ioInstance) return;
  ioInstance.emit('mailboxUpdated', mailbox);
}

export function emitHealthUpdated(mailboxId: string, health: HealthSnapshot): void {
  if (!ioInstance) return;
  ioInstance.emit('healthUpdated', { mailboxId, health });
}

export function emitScheduleUpdated(): void {
  if (!ioInstance) return;
  ioInstance.emit('scheduleUpdated');
}
