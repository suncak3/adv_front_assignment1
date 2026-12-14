import type { HttpClient } from '@/core/http';
import type { NotificationDto } from '@/shared/api/contracts';

export interface NotificationsApi {
  list(): Promise<NotificationDto[]>;
  create(notification: NotificationDto): Promise<NotificationDto>;
  markRead(id: string): Promise<NotificationDto | null>;
  markAllRead(): Promise<void>;
}

export const createNotificationsApi = (http: HttpClient): NotificationsApi => ({
  list: () => http.get('/notifications'),
  create: (notification) => http.post('/notifications', notification),
  markRead: (id) => http.patch(`/notifications/${id}/read`),
  markAllRead: () => http.post('/notifications/read-all'),
});
