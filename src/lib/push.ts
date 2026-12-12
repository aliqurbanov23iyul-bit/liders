import * as webpush from 'web-push';
import { deletePushSubscriptionByEndpoint } from '../db/service.ts';

let vapidKeys: { publicKey: string; privateKey: string } | null = null;
let configured = false;

function ensureVapidConfigured() {
  if (configured && vapidKeys) return vapidKeys;

  const envPub = process.env['VAPID_PUBLIC_KEY']?.trim();
  const envPriv = process.env['VAPID_PRIVATE_KEY']?.trim();
  const subject = process.env['VAPID_SUBJECT']?.trim() || 'mailto:info@liders-ansambli.example';

  if (envPub && envPriv) {
    vapidKeys = { publicKey: envPub, privateKey: envPriv };
  } else {
    vapidKeys = webpush.generateVAPIDKeys();
  }

  webpush.setVapidDetails(subject, vapidKeys.publicKey, vapidKeys.privateKey);
  configured = true;
  return vapidKeys;
}

export function getPublicVapidKey(): string {
  return ensureVapidConfigured().publicKey;
}

export async function dispatchWebPush(
  subscriptions: Array<{ endpoint: string; p256dh: string; auth: string }>,
  payload: { title: string; body: string; url?: string; tag?: string },
): Promise<void> {
  if (subscriptions.length === 0) return;
  ensureVapidConfigured();

  const body = JSON.stringify(payload);
  await Promise.allSettled(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          body,
        );
      } catch (err: unknown) {
        const statusCode =
          err && typeof err === 'object' && 'statusCode' in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          await deletePushSubscriptionByEndpoint(sub.endpoint);
        }
      }
    }),
  );
}
