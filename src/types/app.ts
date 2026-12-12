export interface Musician {
  id: number;
  name: string;
  role:string;accessRole:'admin'|'musician';
  initials: string;
  avatarColor: string;
}

export interface Booking {
  id: number;
  weddingDate: string; // YYYY-MM-DD
  venue: string;
  startTime: string | null;
  clientName: string | null;
  contactPhone: string | null;
  notes: string | null;
  status: 'confirmed' | 'cancelled';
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

export interface Activity {
  id: number;
  bookingId: number;
  actorMusicianId: number;
  actorName: string;
  actorInitials: string;
  actorColor: string;
  action: 'created' | 'updated' | 'cancelled';
  weddingDate: string;
  venue: string;
  summaryAz: string;
  createdAt: string;
}

export interface AppNotification {
  id: number;
  recipientMusicianId: number;
  actorMusicianId: number;
  actorName: string;
  actorInitials: string;
  actorColor: string;
  bookingId: number;
  action: 'created' | 'updated' | 'cancelled';
  titleAz: string;
  bodyAz: string;
  weddingDate: string;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export type TabId = 'home' | 'calendar' | 'bookings' | 'notifications';

export interface BootstrapPayload {
  currentMusician: Musician;

  bookings: Booking[];
  activities: Activity[];
  notifications: AppNotification[];
  unreadCount: number;
  pushPublicKey: string;

}
