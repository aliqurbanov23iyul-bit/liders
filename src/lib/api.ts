import type { Activity, Booking, BootstrapPayload } from "../types/app";
import type { BookingInput } from "../utils/bookingRules";

export class ApiClientError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function requestJson<T>(
  url: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = { "Content-Type": "application/json", "X-Lider": "1" };
  const res = await fetch(url, {
    ...init,
    headers,
  });

  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
  };

  if (res.status === 401 && url != "/api/login")
    window.dispatchEvent(new Event("signedout"));
  if (!res.ok) {
    throw new ApiClientError(
      data.error ||
        "Sorğu zamanı xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.",
      res.status,
      data.code,
    );
  }

  return data as T;
}

export function fetchBootstrap(): Promise<BootstrapPayload> {
  return requestJson<BootstrapPayload>("/api/bootstrap", { method: "GET" });
}

export function createBookingApi(
  payload: BookingInput,
): Promise<{ booking: Booking; activity: Activity }> {
  return requestJson("/api/bookings", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateBookingApi(
  id: number,
  payload: BookingInput,
): Promise<{ booking: Booking; activity: Activity }> {
  return requestJson(`/api/bookings/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function cancelBookingApi(
  id: number,
): Promise<{ booking: Booking; activity: Activity }> {
  return requestJson(`/api/bookings/${id}/cancel`, {
    method: "POST",
  });
}

export function markNotificationReadApi(id: number): Promise<{ ok: boolean }> {
  return requestJson(`/api/notifications/${id}/read`, { method: "POST" });
}

export function markAllNotificationsReadApi(): Promise<{ ok: boolean }> {
  return requestJson("/api/notifications/read-all", { method: "POST" });
}

export function savePushSubscriptionApi(
  sub: PushSubscriptionJSON,
): Promise<{ ok: boolean }> {
  return requestJson("/api/push/subscribe", {
    method: "POST",
    body: JSON.stringify({
      endpoint: sub.endpoint,
      keys: sub.keys,
    }),
  });
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}
