import { apiFetch, type ApiResponse } from '@/lib/api/client';
import type { NotificationItem, NotificationSummary } from '@/types/notification';

export async function fetchMyNotifications(): Promise<ApiResponse<NotificationSummary>> {
  return apiFetch<NotificationSummary>('/api/v1/notifications');
}

export async function fetchUnreadNotificationCount(): Promise<
  ApiResponse<{ unreadCount: number }>
> {
  return apiFetch<{ unreadCount: number }>('/api/v1/notifications/unread-count');
}

export async function markNotificationRead(
  notificationId: string
): Promise<ApiResponse<NotificationItem>> {
  return apiFetch<NotificationItem>(`/api/v1/notifications/${notificationId}/read`, {
    method: 'POST',
  });
}

export async function markAllNotificationsRead(): Promise<ApiResponse<void>> {
  return apiFetch<void>('/api/v1/notifications/read-all', {
    method: 'POST',
  });
}

export async function confirmAttendanceFromNotification(
  notificationId: string
): Promise<ApiResponse<NotificationItem>> {
  return apiFetch<NotificationItem>(
    `/api/v1/notifications/${notificationId}/confirm-attendance`,
    { method: 'POST' }
  );
}
