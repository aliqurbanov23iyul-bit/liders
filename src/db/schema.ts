import { relations, sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const musicians = pgTable("musicians", {
  id: serial("id").primaryKey(),
  uid: text("uid").notNull().unique(),
  name: text("name").notNull(),
  role: text("role").notNull(),
  initials: text("initials").notNull(),
  avatarColor: text("avatar_color").notNull(),
  email: text("email").notNull(),
  isTestIdentity: boolean("is_test_identity").notNull().default(false),
  active: boolean("active").notNull().default(false),
  accessRole: text("access_role"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const bookings = pgTable(
  "bookings",
  {
    id: serial("id").primaryKey(),
    weddingDate: text("wedding_date").notNull(), // YYYY-MM-DD (Asia/Baku)
    venue: text("venue").notNull(),
    startTime: text("start_time"), // HH:MM (24-hour, optional)
    clientName: text("client_name"),
    contactPhone: text("contact_phone"),
    notes: text("notes"),
    status: text("status").notNull().default("confirmed"), // 'confirmed' | 'cancelled'
    createdByMusicianId: integer("created_by_musician_id")
      .references(() => musicians.id)
      .notNull(),
    updatedByMusicianId: integer("updated_by_musician_id").references(
      () => musicians.id,
    ),
    cancelledByMusicianId: integer("cancelled_by_musician_id").references(
      () => musicians.id,
    ),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("bookings_active_wedding_date_uidx")
      .on(table.weddingDate)
      .where(sql`${table.status} = 'confirmed'`),
    index("bookings_wedding_date_idx").on(table.weddingDate),
    index("bookings_status_idx").on(table.status),
  ],
);

export const activities = pgTable(
  "activities",
  {
    id: serial("id").primaryKey(),
    bookingId: integer("booking_id")
      .references(() => bookings.id, { onDelete: "cascade" })
      .notNull(),
    actorMusicianId: integer("actor_musician_id")
      .references(() => musicians.id)
      .notNull(),
    action: text("action").notNull(), // 'created' | 'updated' | 'cancelled'
    weddingDate: text("wedding_date").notNull(),
    venue: text("venue").notNull(),
    summaryAz: text("summary_az").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("activities_created_at_idx").on(table.createdAt)],
);

export const notifications = pgTable(
  "notifications",
  {
    id: serial("id").primaryKey(),
    recipientMusicianId: integer("recipient_musician_id")
      .references(() => musicians.id, { onDelete: "cascade" })
      .notNull(),
    actorMusicianId: integer("actor_musician_id")
      .references(() => musicians.id)
      .notNull(),
    bookingId: integer("booking_id")
      .references(() => bookings.id, { onDelete: "cascade" })
      .notNull(),
    action: text("action").notNull(), // 'created' | 'updated' | 'cancelled'
    titleAz: text("title_az").notNull(),
    bodyAz: text("body_az").notNull(),
    weddingDate: text("wedding_date").notNull(),
    isRead: boolean("is_read").notNull().default(false),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("notifications_recipient_idx").on(
      table.recipientMusicianId,
      table.createdAt,
    ),
  ],
);

export const pushSubscriptions = pgTable("push_subscriptions", {
  id: serial("id").primaryKey(),
  musicianId: integer("musician_id")
    .references(() => musicians.id, { onDelete: "cascade" })
    .notNull(),
  sessionId: integer("session_id"),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const musiciansRelations = relations(musicians, ({ many }) => ({
  createdBookings: many(bookings),
  notifications: many(notifications),
  activities: many(activities),
  pushSubscriptions: many(pushSubscriptions),
}));

export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  creator: one(musicians, {
    fields: [bookings.createdByMusicianId],
    references: [musicians.id],
  }),
  activities: many(activities),
  notifications: many(notifications),
}));

export const activitiesRelations = relations(activities, ({ one }) => ({
  booking: one(bookings, {
    fields: [activities.bookingId],
    references: [bookings.id],
  }),
  actor: one(musicians, {
    fields: [activities.actorMusicianId],
    references: [musicians.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  recipient: one(musicians, {
    fields: [notifications.recipientMusicianId],
    references: [musicians.id],
  }),
  actor: one(musicians, {
    fields: [notifications.actorMusicianId],
    references: [musicians.id],
  }),
  booking: one(bookings, {
    fields: [notifications.bookingId],
    references: [bookings.id],
  }),
}));
