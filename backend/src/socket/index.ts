// =============================================================================
// Socket Module – Re-exports
// =============================================================================

// Main setup & helper
export { setupSocket, getIO } from '../config/socket';
export type { AuthenticatedSocket } from '../config/socket';

// Domain handlers
export { setupChatHandler } from './chatHandler';
export {
  setupNotificationHandler,
  sendNotification,
  sendNotificationToMany,
} from './notificationHandler';
export type { NotificationPayload } from './notificationHandler';
