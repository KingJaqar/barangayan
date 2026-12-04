import { beginAttempt, notify } from '@/lib/notify';

// The login form and admin shell share this one-time notice across client navigation.
let pendingUserId: string | null = null;

export function setPendingAdminWelcome(userId: string | null) {
  pendingUserId = userId;
}

export function showPendingAdminWelcome(userId: string | null) {
  const shouldShow = userId !== null && userId === pendingUserId;
  pendingUserId = null;
  if (shouldShow) notify.success('Welcome back', { id: beginAttempt('admin-login') });
}
