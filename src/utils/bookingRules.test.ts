import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildNotificationContent,
  filterBookingsForView,
  selectNextUpcomingBooking,
  validateBookingPayload,
} from './bookingRules';

test('validates minimal two-field booking payload', () => {
  const ok = validateBookingPayload({
    weddingDate: '2026-12-23',
    venue: '  Talaçay Şadlıq Sarayı  ',
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.data.venue, 'Talaçay Şadlıq Sarayı');
    assert.equal(ok.data.startTime, null);
  }

  const badDate = validateBookingPayload({ weddingDate: '2026-02-30', venue: 'Bakı' });
  assert.equal(badDate.ok, false);

  const badVenue = validateBookingPayload({ weddingDate: '2026-12-23', venue: 'A' });
  assert.equal(badVenue.ok, false);

  const badTime = validateBookingPayload({
    weddingDate: '2026-12-23',
    venue: 'Talaçay',
    startTime: '25:00',
  });
  assert.equal(badTime.ok, false);
});

test('builds natural Azerbaijani notifications', () => {
  assert.deepEqual(
    buildNotificationContent({
      actorName: 'Nazim',
      action: 'created',
      weddingDate: '2026-07-23',
      venue: 'Talaçay Şadlıq Sarayı',
    }),
    {
      titleAz: 'Nazim 23 iyul tarixi üçün toy sifarişi əlavə etdi — Talaçay Şadlıq Sarayı.',
      bodyAz: '',
    },
  );
});

test('selects earliest upcoming confirmed booking', () => {
  const items = [
    { id: 1, weddingDate: '2026-12-10', status: 'confirmed' },
    { id: 2, weddingDate: '2026-12-15', status: 'cancelled' },
    { id: 3, weddingDate: '2026-12-25', status: 'confirmed' },
    { id: 4, weddingDate: '2026-12-18', status: 'confirmed' },
  ];
  assert.equal(selectNextUpcomingBooking(items, '2026-12-12')?.id, 4);
  const sorted = filterBookingsForView(items, 'active', '2026-12-12');
  assert.deepEqual(
    sorted.map((i) => i.id),
    [4, 3, 1],
  );
});
