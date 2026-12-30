import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { calculatePrayerTimes, localizePrayerName, localizeTime } from './islamicTools';
import type { AppSettings } from '../types/quran';

export function isNativeAndroid(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export async function requestNativeNotificationPermission(): Promise<'granted' | 'denied' | 'default' | 'unsupported'> {
  if (!isNativeAndroid()) return 'unsupported';
  try {
    const res = await LocalNotifications.requestPermissions();
    if (res.display === 'granted') return 'granted';
    if (res.display === 'denied') return 'denied';
    return 'default';
  } catch {
    return 'unsupported';
  }
}

/**
 * Play a gentle, calm harmonic chime via Web Audio API when an alert triggers.
 */
export function playAlertChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const freqs = [523.25, 659.25]; // calm C5 -> E5 soft chime
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.22);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.09, now + idx * 0.22 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.22 + 1.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.22);
      osc.stop(now + idx * 0.22 + 1.2);
    });
    window.setTimeout(() => {
      ctx.close().catch(() => undefined);
    }, 1800);
  } catch {
    // ignore audio autoplay restriction errors
  }
}

function parseClockMinutes(str: string): number {
  const m = str.match(/(\d{1,2}):(\d{2})/);
  if (!m) return -1;
  let h = Number(m[1]);
  const min = Number(m[2]);
  if (/pm/i.test(str) && h !== 12) h += 12;
  if (/am/i.test(str) && h === 12) h = 0;
  return h * 60 + min;
}

/**
 * Schedules today's & tomorrow's native Android local notifications so alerts
 * trigger reliably even when the phone screen is locked or app is closed.
 */
export async function syncNativePrayerNotifications(settings: AppSettings): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
    }

    const enabled =
      settings.prayerAlertsEnabled || settings.sehriIftarAlertsEnabled || settings.remindersEnabled;
    if (!enabled) return;

    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') return;

    const lang = settings.uiLanguage;
    const notifications: Array<{
      id: number;
      title: string;
      body: string;
      schedule: { at: Date; allowWhileIdle: boolean };
    }> = [];

    let nextId = 1001;
    const now = new Date();

    for (let dayOffset = 0; dayOffset <= 1; dayOffset++) {
      const targetDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset, 12, 0, 0);
      const sched = calculatePrayerTimes(
        targetDay,
        settings.prayerLocation.lat,
        settings.prayerLocation.lng,
        settings.prayerMethod,
        settings.asrSchool,
        settings.prayerLocation.timezoneOffsetHours
      );

      const makeAtDate = (minutesFromMidnight: number): Date | null => {
        if (minutesFromMidnight < 0) return null;
        const d = new Date(
          targetDay.getFullYear(),
          targetDay.getMonth(),
          targetDay.getDate(),
          Math.floor(minutesFromMidnight / 60),
          minutesFromMidnight % 60,
          0
        );
        return d.getTime() > now.getTime() + 5000 ? d : null;
      };

      if (settings.prayerAlertsEnabled) {
        const prayers: Array<[string, string]> = [
          ['Fajr', sched.fajr],
          ['Dhuhr', sched.dhuhr],
          ['Asr', sched.asr],
          ['Maghrib', sched.maghrib],
          ['Isha', sched.isha],
        ];
        for (const [name, tStr] of prayers) {
          const at = makeAtDate(parseClockMinutes(tStr));
          if (!at) continue;
          const localName = localizePrayerName(name, lang);
          const localTime = localizeTime(tStr, lang);
          notifications.push({
            id: nextId++,
            title: lang === 'bn' ? `${localName} এর ওয়াক্ত হয়েছে` : `${localName} Prayer Time`,
            body:
              lang === 'bn'
                ? `${localName} শুরু হয়েছে (${localTime})`
                : `It is time for ${localName} (${localTime}).`,
            schedule: { at, allowWhileIdle: true },
          });
        }
      }

      if (settings.sehriIftarAlertsEnabled) {
        const sehriAt = makeAtDate(Math.max(0, parseClockMinutes(sched.sehriEnd) - 10));
        if (sehriAt) {
          notifications.push({
            id: nextId++,
            title: lang === 'bn' ? 'সাহরির শেষ সময় আসন্ন' : 'Sehri Ending Soon',
            body:
              lang === 'bn'
                ? `সাহরি শেষ হতে ১০ মিনিট বাকি (${localizeTime(sched.sehriEnd, lang)})`
                : `10 minutes until Sehri ends (${sched.sehriEnd}).`,
            schedule: { at: sehriAt, allowWhileIdle: true },
          });
        }
        const iftarAt = makeAtDate(parseClockMinutes(sched.iftar));
        if (iftarAt) {
          notifications.push({
            id: nextId++,
            title: lang === 'bn' ? 'ইফতারের সময় হয়েছে' : 'Iftar Time',
            body:
              lang === 'bn'
                ? `আলহামদুলিল্লাহ! ইফতারের সময় হয়েছে (${localizeTime(sched.iftar, lang)})`
                : `It is time for Iftar (${sched.iftar}).`,
            schedule: { at: iftarAt, allowWhileIdle: true },
          });
        }
      }

      if (settings.remindersEnabled && settings.reminderTime) {
        const [rh, rm] = settings.reminderTime.split(':').map(Number);
        if (Number.isFinite(rh) && Number.isFinite(rm)) {
          const at = makeAtDate(rh * 60 + rm);
          if (at) {
            notifications.push({
              id: nextId++,
              title: lang === 'bn' ? 'কুরআন তিলাওয়াতের সময়' : 'Daily Quran Reminder',
              body:
                lang === 'bn'
                  ? 'আজকের তিলাওয়াত ও অধ্যয়ন শুরু করুন।'
                  : 'Take a peaceful moment for your daily Quran reading.',
              schedule: { at, allowWhileIdle: true },
            });
          }
        }
      }
    }

    if (notifications.length > 0) {
      await LocalNotifications.schedule({ notifications });
    }
  } catch {
    // Graceful no-op if native plugin unavailable in WebView/browser
  }
}
