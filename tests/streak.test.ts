import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { calculateStreak } from '../src/renderer/utils/streak';
import { makeTask } from './helpers/testDb';

// Задача, выполненная в полдень по местному времени `daysAgo` дней назад.
const doneDaysAgo = (daysAgo: number) =>
  makeTask({
    done: true,
    completedAt: new Date(2026, 11, 25 - daysAgo, 12).toISOString(),
  });

describe('calculateStreak — серия дней подряд', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 25, 18, 0));
  });
  afterEach(() => vi.useRealTimers());

  it('равна 0 без выполненных задач', () => {
    expect(calculateStreak([])).toBe(0);
    expect(calculateStreak([makeTask()])).toBe(0);
  });

  it('считает дни подряд, включая сегодня', () => {
    expect(calculateStreak([doneDaysAgo(0), doneDaysAgo(1), doneDaysAgo(2)])).toBe(3);
  });

  it('не обрывается, если сегодня ещё ничего не сделано', () => {
    expect(calculateStreak([doneDaysAgo(1), doneDaysAgo(2)])).toBe(2);
  });

  it('обрывается на пропущенном дне', () => {
    expect(calculateStreak([doneDaysAgo(0), doneDaysAgo(2), doneDaysAgo(3)])).toBe(1);
  });

  it('равна 0, если последняя задача выполнена позавчера', () => {
    expect(calculateStreak([doneDaysAgo(2)])).toBe(0);
  });

  it('считает несколько задач за один день одним днём', () => {
    expect(calculateStreak([doneDaysAgo(0), doneDaysAgo(0)])).toBe(1);
  });
});
