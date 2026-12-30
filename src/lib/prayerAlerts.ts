import { playAlertChime } from './nativeAlerts';

const FIRED_KEY = 'qm_fired_alerts_v1';

export type AlertPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

export function getNotificationPermission(): AlertPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<AlertPermissionState> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

function getFiredMap(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(FIRED_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

function markFired(id: string): void {
  try {
    const prev = getFiredMap();
    const todayPrefix = id.split(':')[0];
    // Keep only today's keys so storage stays tiny
    const cleaned: Record<string, boolean> = {};
    for (const k of Object.keys(prev)) {
      if (k.startsWith(todayPrefix)) cleaned[k] = true;
    }
    cleaned[id] = true;
    localStorage.setItem(FIRED_KEY, JSON.stringify(cleaned));
  } catch {
    // ignore storage errors
  }
}

export function fireNotification(
  title: string,
  body: string,
  tag?: string,
  playChime = false
): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;
  try {
    new Notification(title, {
      body,
      tag,
      icon: '/pwa-192x192.png',
    });
    if (playChime) playAlertChime();
    return true;
  } catch {
    return false;
  }
}

export function maybeFireScheduledAlert(
  uniqueKey: string,
  title: string,
  body: string,
  playChime = false
): boolean {
  const fired = getFiredMap();
  if (fired[uniqueKey]) return false;
  const ok = fireNotification(title, body, uniqueKey, playChime);
  if (ok) markFired(uniqueKey);
  return ok;
}
