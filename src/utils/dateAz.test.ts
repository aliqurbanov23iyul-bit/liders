import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCalendarGrid,
  formatDateAz,
  formatDateShortAz,
  formatDateWithWeekdayAz,
  getDaysUntilAz,
  isValidDateStr,
  isValidTime24,
} from './dateAz';

test('formats Azerbaijani dates cleanly', () => {
  assert.equal(formatDateAz('2026-12-23'), '23 dekabr 2026');
  assert.equal(formatDateShortAz('2026-07-23'), '23 iyul');
  assert.equal(formatDateWithWeekdayAz('2026-12-23'), '23 dekabr 2026, Çərşənbə');
});

test('validates real calendar dates and 24-hour times', () => {
  assert.equal(isValidDateStr('2026-12-23'), true);
  assert.equal(isValidDateStr('2026-02-29'), false);
  assert.equal(isValidDateStr('2024-02-29'), true);
  assert.equal(isValidTime24('18:30'), true);
  assert.equal(isValidTime24('23:59'), true);
  assert.equal(isValidTime24('24:00'), false);
});

test('computes days until wedding in Azerbaijani', () => {
  assert.deepEqual(getDaysUntilAz('2026-12-12', '2026-12-12'), { days: 0, label: 'Bu gün' });
  assert.deepEqual(getDaysUntilAz('2026-12-13', '2026-12-12'), { days: 1, label: 'Sabah' });
  assert.deepEqual(getDaysUntilAz('2026-12-23', '2026-12-12'), { days: 11, label: '11 gün qalıb' });
  assert.deepEqual(getDaysUntilAz('2026-12-10', '2026-12-12'), { days: -2, label: 'Baş tutub' });
});

test('builds Monday-first calendar grid for December 2026', () => {
  const cells = buildCalendarGrid(2026, 11); // December 2026
  assert.equal(cells.length, 35);
  // Dec 1, 2026 is Tuesday -> Monday Nov 30 is cell[0], Dec 1 is cell[1]
  assert.equal(cells[0].dateStr, '2026-11-30');
  assert.equal(cells[0].isCurrentMonth, false);
  assert.equal(cells[1].dateStr, '2026-12-01');
  assert.equal(cells[1].isCurrentMonth, true);
  assert.equal(cells[32].dateStr, '2027-01-01');
  assert.equal(cells[32].isCurrentMonth, false);
});
