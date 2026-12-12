import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import express from "express";
import { WebSocket, WebSocketServer } from "ws";
import {
  listBookings,
  listActivities,
  listNotificationsForMusician,
  createBooking,
  updateBooking,
  cancelBooking,
  markNotificationRead,
  markAllNotificationsRead,
  savePushSubscription,
  getPushSubscriptionsExcluding,
  AppError,
  type BookingDTO,
  type ActivityDTO,
  type NotificationDTO,
} from "./src/db/service.ts";
import {
  install,
  session,
  origin,
  type AuthRequest,
} from "./src/middleware/auth.ts";
import {
  validateBookingPayload,
  type BookingAction,
} from "./src/utils/bookingRules.ts";
import { dispatchWebPush, getPublicVapidKey } from "./src/lib/push.ts";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
export default app;
app.disable("x-powered-by");
app.use(express.json({ limit: "256kb" }));

const server = http.createServer(app);
install(app);
const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 });
const sockets = new Map<WebSocket, http.IncomingMessage>();
server.on("upgrade", async (r, s, h) => {
  try {
    if (r.url === "/ws" && r.headers.origin === origin && (await session(r))) {
      wss.handleUpgrade(r, s, h, (ws) => {
        sockets.set(ws, r);
        ws.on("error", () => ws.terminate());
        ws.on("close", () => sockets.delete(ws));
      });
      return;
    }
  } catch {}
  s.destroy();
});
async function eachSocket(send?: (w: WebSocket, id: number) => void) {
  for (const [w, r] of sockets) {
    const u = await session(r).catch(() => null);
    if (!u) w.close(4001);
    else if (w.readyState === 1) send?.(w, u.id);
  }
}
if (!process.env.VERCEL) setInterval(() => void eachSocket(), 5000);
function broadcastBookingChange(payload: {
  action: BookingAction;
  booking: BookingDTO;
  activity: ActivityDTO;
  actorMusicianId: number;
  notifications: NotificationDTO[];
}) {
  void eachSocket((w, id) =>
    w.send(
      JSON.stringify({
        ...payload,
        type: "booking:changed",
        notifications: payload.notifications.filter(
          (n) => n.recipientMusicianId === id,
        ),
      }),
    ),
  );
}
app.get("/api/bootstrap", async (req: AuthRequest, res) => {
  try {
    const currentMusician = req.musician!;
    const [bookingsList, activitiesList, notificationsList] = await Promise.all(
      [
        listBookings(),
        listActivities(30),
        listNotificationsForMusician(currentMusician.id, 60),
      ],
    );

    const unreadCount = notificationsList.filter((n) => !n.isRead).length;

    res.json({
      currentMusician,
      bookings: bookingsList,
      activities: activitiesList,
      notifications: notificationsList,
      unreadCount,
      pushPublicKey: getPublicVapidKey(),
    });
  } catch (error) {
    const err = error instanceof AppError ? error : null;
    res
      .status(err?.status ?? 500)
      .json({ error: err?.message ?? "Məlumatlar yüklənmədi." });
  }
});

app.post("/api/bookings", async (req: AuthRequest, res) => {
  try {
    const validation = validateBookingPayload(req.body ?? {});
    if (!validation.ok) {
      res.status(400).json({ error: validation.errorAz });
      return;
    }

    const actor = req.musician!;
    const result = await createBooking(actor, validation.data);

    broadcastBookingChange({
      action: "created",
      booking: result.booking,
      activity: result.activity,
      actorMusicianId: actor.id,
      notifications: result.notifications,
    });

    const pushSubs = await getPushSubscriptionsExcluding(actor.id);
    void dispatchWebPush(pushSubs, {
      title: result.notifContent.titleAz,
      body: result.notifContent.bodyAz,
      url: "/",
      tag: `booking-${result.booking.id}`,
    });

    res.status(201).json({
      booking: result.booking,
      activity: result.activity,
    });
  } catch (error) {
    const err = error instanceof AppError ? error : null;
    res.status(err?.status ?? 500).json({
      error: err?.message ?? "Sifariş əlavə edilərkən xəta baş verdi.",
      code: err?.code,
    });
  }
});

app.patch("/api/bookings/:id", async (req: AuthRequest, res) => {
  try {
    const bookingId = Number.parseInt(req.params["id"] ?? "", 10);
    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      res.status(400).json({ error: "Sifariş identifikatoru yanlışdır." });
      return;
    }

    const validation = validateBookingPayload(req.body ?? {});
    if (!validation.ok) {
      res.status(400).json({ error: validation.errorAz });
      return;
    }

    const actor = req.musician!;
    const result = await updateBooking(actor, bookingId, validation.data);

    broadcastBookingChange({
      action: "updated",
      booking: result.booking,
      activity: result.activity,
      actorMusicianId: actor.id,
      notifications: result.notifications,
    });

    const pushSubs = await getPushSubscriptionsExcluding(actor.id);
    void dispatchWebPush(pushSubs, {
      title: result.notifContent.titleAz,
      body: result.notifContent.bodyAz,
      url: "/",
      tag: `booking-${result.booking.id}`,
    });

    res.json({
      booking: result.booking,
      activity: result.activity,
    });
  } catch (error) {
    const err = error instanceof AppError ? error : null;
    res.status(err?.status ?? 500).json({
      error: err?.message ?? "Sifariş yenilənərkən xəta baş verdi.",
      code: err?.code,
    });
  }
});

app.post("/api/bookings/:id/cancel", async (req: AuthRequest, res) => {
  try {
    const bookingId = Number.parseInt(req.params["id"] ?? "", 10);
    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      res.status(400).json({ error: "Sifariş identifikatoru yanlışdır." });
      return;
    }

    const actor = req.musician!;
    const result = await cancelBooking(actor, bookingId);

    broadcastBookingChange({
      action: "cancelled",
      booking: result.booking,
      activity: result.activity,
      actorMusicianId: actor.id,
      notifications: result.notifications,
    });

    const pushSubs = await getPushSubscriptionsExcluding(actor.id);
    void dispatchWebPush(pushSubs, {
      title: result.notifContent.titleAz,
      body: result.notifContent.bodyAz,
      url: "/",
      tag: `booking-${result.booking.id}`,
    });

    res.json({
      booking: result.booking,
      activity: result.activity,
    });
  } catch (error) {
    const err = error instanceof AppError ? error : null;
    res.status(err?.status ?? 500).json({
      error: err?.message ?? "Sifariş ləğv edilərkən xəta baş verdi.",
      code: err?.code,
    });
  }
});

app.post("/api/notifications/:id/read", async (req: AuthRequest, res) => {
  try {
    const notifId = Number.parseInt(req.params["id"] ?? "", 10);
    if (!Number.isInteger(notifId) || notifId <= 0) {
      res.status(400).json({ error: "Bildiriş tapılmadı." });
      return;
    }
    await markNotificationRead(req.musician!.id, notifId);
    res.json({ ok: true });
  } catch (error) {
    const err = error instanceof AppError ? error : null;
    res
      .status(err?.status ?? 500)
      .json({ error: err?.message ?? "Bildiriş yenilənmədi." });
  }
});

app.post("/api/notifications/read-all", async (req: AuthRequest, res) => {
  try {
    await markAllNotificationsRead(req.musician!.id);
    res.json({ ok: true });
  } catch (error) {
    const err = error instanceof AppError ? error : null;
    res
      .status(err?.status ?? 500)
      .json({ error: err?.message ?? "Bildirişlər yenilənmədi." });
  }
});

app.post("/api/push/subscribe", async (req: AuthRequest, res) => {
  try {
    const body = req.body as {
      endpoint?: string;
      keys?: { p256dh?: string; auth?: string };
    };
    if (
      !body?.endpoint ||
      typeof body.endpoint !== "string" ||
      !/^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)?push\.apple\.com)\//.test(
        body.endpoint,
      ) ||
      !body.keys?.p256dh ||
      !body.keys?.auth
    ) {
      res.status(400).json({ error: "Push abunəlik məlumatı natamamdır." });
      return;
    }
    await savePushSubscription(req.musician!.id, req.sid!, {
      endpoint: body.endpoint,
      keys: {
        p256dh: body.keys.p256dh,
        auth: body.keys.auth,
      },
    });
    res.json({ ok: true });
  } catch (error) {
    const err = error instanceof AppError ? error : null;
    res
      .status(err?.status ?? 500)
      .json({ error: err?.message ?? "Abunəlik saxlanılmadı." });
  }
});

// Error fallback for /api routes
app.use(
  "/api",
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    if (err instanceof AppError) {
      res.status(err.status).json({ error: err.message, code: err.code });
      return;
    }
    res.status(500).json({ error: "Server xətası baş verdi." });
  },
);

async function startServer() {
  {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const port = Number.parseInt(process.env["PORT"] ?? "3000", 10) || 3000;
  server.listen(port, "127.0.0.1", () => {
    console.log(
      `Lider S Ansambli server listening on http://127.0.0.1:${port}`,
    );
  });
}

if (!process.env.VERCEL) startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
