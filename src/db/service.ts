import { sql, and, desc, eq, ne } from "drizzle-orm";
import { db } from "./index.ts";
import {
  activities,
  bookings,
  musicians,
  notifications,
  pushSubscriptions,
} from "./schema.ts";
import type { MusicianRecord } from "../middleware/auth.ts";
import {
  buildNotificationContent,
  type BookingAction,
  type ValidatedBookingInput,
} from "../utils/bookingRules.ts";
import { formatDateShortAz } from "../utils/dateAz.ts";

export class AppError extends Error {
  status: number;
  code: string;

  constructor(
    message: string,
    status = 400,
    code = "BAD_REQUEST",
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.status = status;
    this.code = code;
  }
}

export interface BookingDTO {
  id: number;
  weddingDate: string;
  venue: string;
  startTime: string | null;
  clientName: string | null;
  contactPhone: string | null;
  notes: string | null;
  status: "confirmed" | "cancelled";
  createdByMusicianId: number;
  createdByName: string;
  createdByInitials: string;
  createdByColor: string;
  updatedByName: string | null;
  cancelledByName: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityDTO {
  id: number;
  bookingId: number;
  actorMusicianId: number;
  actorName: string;
  actorInitials: string;
  actorColor: string;
  action: BookingAction;
  weddingDate: string;
  venue: string;
  summaryAz: string;
  createdAt: string;
}

export interface NotificationDTO {
  id: number;
  recipientMusicianId: number;
  actorMusicianId: number;
  actorName: string;
  actorInitials: string;
  actorColor: string;
  bookingId: number;
  action: BookingAction;
  titleAz: string;
  bodyAz: string;
  weddingDate: string;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

async function getMusicianMap(): Promise<Map<number, MusicianRecord>> {
  const rows = await db.select().from(musicians);
  return new Map(rows.map((m) => [m.id, m]));
}

function toBookingDTO(
  row: typeof bookings.$inferSelect,
  musicianMap: Map<number, MusicianRecord>,
): BookingDTO {
  const creator = musicianMap.get(row.createdByMusicianId);
  const updater = row.updatedByMusicianId
    ? musicianMap.get(row.updatedByMusicianId)
    : undefined;
  const canceller = row.cancelledByMusicianId
    ? musicianMap.get(row.cancelledByMusicianId)
    : undefined;

  return {
    id: row.id,
    weddingDate: row.weddingDate,
    venue: row.venue,
    startTime: row.startTime ?? null,
    clientName: row.clientName ?? null,
    contactPhone: row.contactPhone ?? null,
    notes: row.notes ?? null,
    status: row.status === "cancelled" ? "cancelled" : "confirmed",
    createdByMusicianId: row.createdByMusicianId,
    createdByName: creator?.name ?? "Musiqiçi",
    createdByInitials: creator?.initials ?? "LS",
    createdByColor: creator?.avatarColor ?? "#1E5EFF",
    updatedByName: updater?.name ?? null,
    cancelledByName: canceller?.name ?? null,
    cancelledAt: row.cancelledAt ? row.cancelledAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listBookings(): Promise<BookingDTO[]> {
  try {
    const [rows, musicianMap] = await Promise.all([
      db.select().from(bookings).orderBy(bookings.weddingDate),
      getMusicianMap(),
    ]);
    return rows.map((row) => toBookingDTO(row, musicianMap));
  } catch (error) {
    console.error("Failed to list bookings:", error);
    throw new AppError("Sifarişlər yüklənə bilmədi.", 500, "DB_ERROR", {
      cause: error,
    });
  }
}

export async function listActivities(limit = 25): Promise<ActivityDTO[]> {
  try {
    const [rows, musicianMap] = await Promise.all([
      db
        .select()
        .from(activities)
        .orderBy(desc(activities.createdAt))
        .limit(limit),
      getMusicianMap(),
    ]);

    return rows.map((row) => {
      const actor = musicianMap.get(row.actorMusicianId);
      return {
        id: row.id,
        bookingId: row.bookingId,
        actorMusicianId: row.actorMusicianId,
        actorName: actor?.name ?? "Musiqiçi",
        actorInitials: actor?.initials ?? "LS",
        actorColor: actor?.avatarColor ?? "#1E5EFF",
        action: row.action as BookingAction,
        weddingDate: row.weddingDate,
        venue: row.venue,
        summaryAz: row.summaryAz,
        createdAt: row.createdAt.toISOString(),
      };
    });
  } catch (error) {
    console.error("Failed to list activities:", error);
    throw new AppError(
      "Fəaliyyət tarixçəsi yüklənə bilmədi.",
      500,
      "DB_ERROR",
      { cause: error },
    );
  }
}

export async function listNotificationsForMusician(
  musicianId: number,
  limit = 60,
): Promise<NotificationDTO[]> {
  try {
    const [rows, musicianMap] = await Promise.all([
      db
        .select()
        .from(notifications)
        .where(eq(notifications.recipientMusicianId, musicianId))
        .orderBy(desc(notifications.createdAt))
        .limit(limit),
      getMusicianMap(),
    ]);

    return rows.map((row) => {
      const actor = musicianMap.get(row.actorMusicianId);
      return {
        id: row.id,
        recipientMusicianId: row.recipientMusicianId,
        actorMusicianId: row.actorMusicianId,
        actorName: actor?.name ?? "Musiqiçi",
        actorInitials: actor?.initials ?? "LS",
        actorColor: actor?.avatarColor ?? "#1E5EFF",
        bookingId: row.bookingId,
        action: row.action as BookingAction,
        titleAz: row.titleAz,
        bodyAz: row.bodyAz,
        weddingDate: row.weddingDate,
        isRead: row.isRead,
        readAt: row.readAt ? row.readAt.toISOString() : null,
        createdAt: row.createdAt.toISOString(),
      };
    });
  } catch (error) {
    console.error("Failed to list notifications:", error);
    throw new AppError("Bildirişlər yüklənə bilmədi.", 500, "DB_ERROR", {
      cause: error,
    });
  }
}

function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const errObj = error as { code?: string; cause?: { code?: string } };
  return errObj.code === "23505" || errObj.cause?.code === "23505";
}

function buildActivitySummary(
  actorName: string,
  action: BookingAction,
  weddingDate: string,
  venue: string,
): string {
  const shortDate = formatDateShortAz(weddingDate);
  if (action === "created")
    return `${actorName} ${shortDate} üçün "${venue}" sifarişini əlavə etdi`;
  if (action === "updated")
    return `${actorName} ${shortDate} tarixli "${venue}" sifarişinə düzəliş etdi`;
  return `${actorName} ${shortDate} tarixli "${venue}" sifarişini ləğv etdi`;
}

export async function createBooking(
  actor: MusicianRecord,
  input: ValidatedBookingInput,
) {
  try {
    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ id: bookings.id })
        .from(bookings)
        .where(
          and(
            eq(bookings.weddingDate, input.weddingDate),
            eq(bookings.status, "confirmed"),
          ),
        )
        .limit(1);

      if (existing) {
        throw new AppError(
          `${formatDateShortAz(input.weddingDate)} tarixi artıq başqa toy üçün rezerv edilib.`,
          409,
          "DATE_CONFLICT",
        );
      }

      const [insertedBooking] = await tx
        .insert(bookings)
        .values({
          weddingDate: input.weddingDate,
          venue: input.venue,
          startTime: input.startTime,
          clientName: input.clientName,
          contactPhone: input.contactPhone,
          notes: input.notes,
          status: "confirmed",
          createdByMusicianId: actor.id,
        })
        .returning();

      const summaryAz = buildActivitySummary(
        actor.name,
        "created",
        input.weddingDate,
        input.venue,
      );
      const [insertedActivity] = await tx
        .insert(activities)
        .values({
          bookingId: insertedBooking.id,
          actorMusicianId: actor.id,
          action: "created",
          weddingDate: input.weddingDate,
          venue: input.venue,
          summaryAz,
        })
        .returning();

      const otherMusicians = await tx
        .select()
        .from(musicians)
        .where(and(ne(musicians.id, actor.id), eq(musicians.active, true)));

      const notifContent = buildNotificationContent({
        actorName: actor.name,
        action: "created",
        weddingDate: input.weddingDate,
        venue: input.venue,
      });

      const insertedNotifications =
        otherMusicians.length > 0
          ? await tx
              .insert(notifications)
              .values(
                otherMusicians.map((recipient) => ({
                  recipientMusicianId: recipient.id,
                  actorMusicianId: actor.id,
                  bookingId: insertedBooking.id,
                  action: "created",
                  titleAz: notifContent.titleAz,
                  bodyAz: notifContent.bodyAz,
                  weddingDate: input.weddingDate,
                })),
              )
              .returning()
          : [];

      return {
        insertedBooking,
        insertedActivity,
        insertedNotifications,
        notifContent,
      };
    });

    const musicianMap = await getMusicianMap();
    const bookingDTO = toBookingDTO(result.insertedBooking, musicianMap);
    const activityDTO: ActivityDTO = {
      id: result.insertedActivity.id,
      bookingId: result.insertedActivity.bookingId,
      actorMusicianId: actor.id,
      actorName: actor.name,
      actorInitials: actor.initials,
      actorColor: actor.avatarColor,
      action: "created",
      weddingDate: result.insertedActivity.weddingDate,
      venue: result.insertedActivity.venue,
      summaryAz: result.insertedActivity.summaryAz,
      createdAt: result.insertedActivity.createdAt.toISOString(),
    };

    const notificationDTOs: NotificationDTO[] =
      result.insertedNotifications.map((n) => ({
        id: n.id,
        recipientMusicianId: n.recipientMusicianId,
        actorMusicianId: actor.id,
        actorName: actor.name,
        actorInitials: actor.initials,
        actorColor: actor.avatarColor,
        bookingId: n.bookingId,
        action: "created",
        titleAz: n.titleAz,
        bodyAz: n.bodyAz,
        weddingDate: n.weddingDate,
        isRead: n.isRead,
        readAt: null,
        createdAt: n.createdAt.toISOString(),
      }));

    return {
      booking: bookingDTO,
      activity: activityDTO,
      notifications: notificationDTOs,
      notifContent: result.notifContent,
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (isPgUniqueViolation(error)) {
      throw new AppError(
        `${formatDateShortAz(input.weddingDate)} tarixi artıq başqa toy üçün rezerv edilib.`,
        409,
        "DATE_CONFLICT",
        { cause: error },
      );
    }
    console.error("Failed to create booking:", error);
    throw new AppError("Sifariş yadda saxlanıla bilmədi.", 500, "DB_ERROR", {
      cause: error,
    });
  }
}

export async function updateBooking(
  actor: MusicianRecord,
  bookingId: number,
  input: ValidatedBookingInput,
) {
  try {
    const result = await db.transaction(async (tx) => {
      const [current] = await tx
        .select()
        .from(bookings)
        .where(eq(bookings.id, bookingId))
        .limit(1);

      if (!current) {
        throw new AppError("Sifariş tapılmadı.", 404, "NOT_FOUND");
      }
      if (
        actor.accessRole !== "admin" &&
        current.createdByMusicianId !== actor.id
      )
        throw new AppError("İcazə yoxdur", 403, "DENIED");
      if (current.status === "cancelled") {
        throw new AppError(
          "Ləğv edilmiş sifarişə düzəliş etmək olmaz.",
          400,
          "ALREADY_CANCELLED",
        );
      }

      if (current.weddingDate !== input.weddingDate) {
        const [conflict] = await tx
          .select({ id: bookings.id })
          .from(bookings)
          .where(
            and(
              eq(bookings.weddingDate, input.weddingDate),
              eq(bookings.status, "confirmed"),
              ne(bookings.id, bookingId),
            ),
          )
          .limit(1);

        if (conflict) {
          throw new AppError(
            `${formatDateShortAz(input.weddingDate)} tarixi artıq başqa toy üçün rezerv edilib.`,
            409,
            "DATE_CONFLICT",
          );
        }
      }

      const [updatedBooking] = await tx
        .update(bookings)
        .set({
          weddingDate: input.weddingDate,
          venue: input.venue,
          startTime: input.startTime,
          clientName: input.clientName,
          contactPhone: input.contactPhone,
          notes: input.notes,
          updatedByMusicianId: actor.id,
          updatedAt: new Date(),
        })
        .where(eq(bookings.id, bookingId))
        .returning();

      const summaryAz = buildActivitySummary(
        actor.name,
        "updated",
        input.weddingDate,
        input.venue,
      );
      const [insertedActivity] = await tx
        .insert(activities)
        .values({
          bookingId: updatedBooking.id,
          actorMusicianId: actor.id,
          action: "updated",
          weddingDate: input.weddingDate,
          venue: input.venue,
          summaryAz,
        })
        .returning();

      const otherMusicians = await tx
        .select()
        .from(musicians)
        .where(and(ne(musicians.id, actor.id), eq(musicians.active, true)));

      const notifContent = buildNotificationContent({
        actorName: actor.name,
        action: "updated",
        weddingDate: input.weddingDate,
        venue: input.venue,
      });

      const insertedNotifications =
        otherMusicians.length > 0
          ? await tx
              .insert(notifications)
              .values(
                otherMusicians.map((recipient) => ({
                  recipientMusicianId: recipient.id,
                  actorMusicianId: actor.id,
                  bookingId: updatedBooking.id,
                  action: "updated",
                  titleAz: notifContent.titleAz,
                  bodyAz: notifContent.bodyAz,
                  weddingDate: input.weddingDate,
                })),
              )
              .returning()
          : [];

      return {
        updatedBooking,
        insertedActivity,
        insertedNotifications,
        notifContent,
      };
    });

    const musicianMap = await getMusicianMap();
    const bookingDTO = toBookingDTO(result.updatedBooking, musicianMap);
    const activityDTO: ActivityDTO = {
      id: result.insertedActivity.id,
      bookingId: result.insertedActivity.bookingId,
      actorMusicianId: actor.id,
      actorName: actor.name,
      actorInitials: actor.initials,
      actorColor: actor.avatarColor,
      action: "updated",
      weddingDate: result.insertedActivity.weddingDate,
      venue: result.insertedActivity.venue,
      summaryAz: result.insertedActivity.summaryAz,
      createdAt: result.insertedActivity.createdAt.toISOString(),
    };

    const notificationDTOs: NotificationDTO[] =
      result.insertedNotifications.map((n) => ({
        id: n.id,
        recipientMusicianId: n.recipientMusicianId,
        actorMusicianId: actor.id,
        actorName: actor.name,
        actorInitials: actor.initials,
        actorColor: actor.avatarColor,
        bookingId: n.bookingId,
        action: "updated",
        titleAz: n.titleAz,
        bodyAz: n.bodyAz,
        weddingDate: n.weddingDate,
        isRead: n.isRead,
        readAt: null,
        createdAt: n.createdAt.toISOString(),
      }));

    return {
      booking: bookingDTO,
      activity: activityDTO,
      notifications: notificationDTOs,
      notifContent: result.notifContent,
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (isPgUniqueViolation(error)) {
      throw new AppError(
        `${formatDateShortAz(input.weddingDate)} tarixi artıq başqa toy üçün rezerv edilib.`,
        409,
        "DATE_CONFLICT",
        { cause: error },
      );
    }
    console.error("Failed to update booking:", error);
    throw new AppError("Sifariş yenilənə bilmədi.", 500, "DB_ERROR", {
      cause: error,
    });
  }
}

export async function cancelBooking(actor: MusicianRecord, bookingId: number) {
  try {
    const result = await db.transaction(async (tx) => {
      const [current] = await tx
        .select()
        .from(bookings)
        .where(eq(bookings.id, bookingId))
        .limit(1);

      if (!current) {
        throw new AppError("Sifariş tapılmadı.", 404, "NOT_FOUND");
      }

      if (
        actor.accessRole !== "admin" &&
        current.createdByMusicianId !== actor.id
      )
        throw new AppError("İcazə yoxdur", 403, "DENIED");
      if (current.status === "cancelled") {
        throw new AppError(
          "Bu sifariş artıq ləğv edilib.",
          400,
          "ALREADY_CANCELLED",
        );
      }

      const now = new Date();
      const [cancelledBooking] = await tx
        .update(bookings)
        .set({
          status: "cancelled",
          cancelledByMusicianId: actor.id,
          cancelledAt: now,
          updatedAt: now,
        })
        .where(eq(bookings.id, bookingId))
        .returning();

      const summaryAz = buildActivitySummary(
        actor.name,
        "cancelled",
        current.weddingDate,
        current.venue,
      );

      const [insertedActivity] = await tx
        .insert(activities)
        .values({
          bookingId: cancelledBooking.id,
          actorMusicianId: actor.id,
          action: "cancelled",
          weddingDate: current.weddingDate,
          venue: current.venue,
          summaryAz,
        })
        .returning();

      const otherMusicians = await tx
        .select()
        .from(musicians)
        .where(and(ne(musicians.id, actor.id), eq(musicians.active, true)));

      const notifContent = buildNotificationContent({
        actorName: actor.name,
        action: "cancelled",
        weddingDate: current.weddingDate,
        venue: current.venue,
      });

      const insertedNotifications =
        otherMusicians.length > 0
          ? await tx
              .insert(notifications)
              .values(
                otherMusicians.map((recipient) => ({
                  recipientMusicianId: recipient.id,
                  actorMusicianId: actor.id,
                  bookingId: cancelledBooking.id,
                  action: "cancelled",
                  titleAz: notifContent.titleAz,
                  bodyAz: notifContent.bodyAz,
                  weddingDate: current.weddingDate,
                })),
              )
              .returning()
          : [];

      return {
        cancelledBooking,
        insertedActivity,
        insertedNotifications,
        notifContent,
      };
    });

    const musicianMap = await getMusicianMap();
    const bookingDTO = toBookingDTO(result.cancelledBooking, musicianMap);
    const activityDTO: ActivityDTO = {
      id: result.insertedActivity.id,
      bookingId: result.insertedActivity.bookingId,
      actorMusicianId: actor.id,
      actorName: actor.name,
      actorInitials: actor.initials,
      actorColor: actor.avatarColor,
      action: "cancelled",
      weddingDate: result.insertedActivity.weddingDate,
      venue: result.insertedActivity.venue,
      summaryAz: result.insertedActivity.summaryAz,
      createdAt: result.insertedActivity.createdAt.toISOString(),
    };

    const notificationDTOs: NotificationDTO[] =
      result.insertedNotifications.map((n) => ({
        id: n.id,
        recipientMusicianId: n.recipientMusicianId,
        actorMusicianId: actor.id,
        actorName: actor.name,
        actorInitials: actor.initials,
        actorColor: actor.avatarColor,
        bookingId: n.bookingId,
        action: "cancelled",
        titleAz: n.titleAz,
        bodyAz: n.bodyAz,
        weddingDate: n.weddingDate,
        isRead: n.isRead,
        readAt: null,
        createdAt: n.createdAt.toISOString(),
      }));

    return {
      booking: bookingDTO,
      activity: activityDTO,
      notifications: notificationDTOs,
      notifContent: result.notifContent,
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error("Failed to cancel booking:", error);
    throw new AppError("Sifariş ləğv edilə bilmədi.", 500, "DB_ERROR", {
      cause: error,
    });
  }
}

export async function markNotificationRead(
  musicianId: number,
  notificationId: number,
) {
  try {
    await db
      .update(notifications)
      .set({ isRead: true, readAt: new Date() })
      .where(
        and(
          eq(notifications.id, notificationId),
          eq(notifications.recipientMusicianId, musicianId),
        ),
      );
  } catch (error) {
    console.error("Failed to mark notification read:", error);
    throw new AppError("Bildiriş yenilənə bilmədi.", 500, "DB_ERROR", {
      cause: error,
    });
  }
}

export async function markAllNotificationsRead(musicianId: number) {
  try {
    await db
      .update(notifications)
      .set({ isRead: true, readAt: new Date() })
      .where(
        and(
          eq(notifications.recipientMusicianId, musicianId),
          eq(notifications.isRead, false),
        ),
      );
  } catch (error) {
    console.error("Failed to mark all notifications read:", error);
    throw new AppError("Bildirişlər yenilənə bilmədi.", 500, "DB_ERROR", {
      cause: error,
    });
  }
}

export async function savePushSubscription(
  musicianId: number,
  sessionId: number,
  sub: { endpoint: string; keys: { p256dh: string; auth: string } },
) {
  try {
    await db
      .insert(pushSubscriptions)
      .values({
        musicianId,
        sessionId,
        endpoint: sub.endpoint,
        p256dh: sub.keys.p256dh,
        auth: sub.keys.auth,
      })
      .onConflictDoUpdate({
        target: pushSubscriptions.endpoint,
        set: {
          musicianId,
          sessionId,
          p256dh: sub.keys.p256dh,
          auth: sub.keys.auth,
        },
      });
  } catch (error) {
    console.error("Failed to save push subscription:", error);
    throw new AppError(
      "Bildiriş abunəliyi yadda saxlanılmadı.",
      500,
      "DB_ERROR",
      { cause: error },
    );
  }
}

export async function getPushSubscriptionsExcluding(actorMusicianId: number) {
  try {
    return await db
      .select()
      .from(pushSubscriptions)
      .where(
        and(
          ne(pushSubscriptions.musicianId, actorMusicianId),
          sql`session_id in (select id from sessions where revoked is null and expires>now())`,
        ),
      );
  } catch (error) {
    console.error("Failed to load push subscriptions:", error);
    return [];
  }
}

export async function deletePushSubscriptionByEndpoint(endpoint: string) {
  try {
    await db
      .delete(pushSubscriptions)
      .where(eq(pushSubscriptions.endpoint, endpoint));
  } catch (error) {
    console.error("Failed to delete stale push subscription:", error);
  }
}
