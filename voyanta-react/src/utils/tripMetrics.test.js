import {
  getTripStatus,
  filterTripsByStatus,
  computeDashboardMetrics,
  formatInr
} from './tripMetrics.js';

describe('tripMetrics unit tests', () => {
  const refDate = new Date('2026-06-15T12:00:00Z');
  const trips = [
    { id: 't1', title: 'Jaipur', startDate: '2026-07-01', endDate: '2026-07-05', budget: 40000 },
    { id: 't2', title: 'Goa', startDate: '2026-06-14', endDate: '2026-06-18', budget: 25000 },
    { id: 't3', title: 'Prague', startDate: '2026-05-01', endDate: '2026-05-07', budget: 90000 }
  ];
  const expenses = [
    { id: 'e1', tripId: 't1', amount: 5000, category: 'Stay' },
    { id: 'e2', tripId: 't2', amount: 5000, category: 'Transport' },
    { id: 'e3', tripId: 'unrelated', amount: 9999, category: 'Food' }
  ];

  test('getTripStatus classifies upcoming, active, and completed trips', () => {
    expect(getTripStatus(trips[0], refDate)).toBe('upcoming');
    expect(getTripStatus(trips[1], refDate)).toBe('active');
    expect(getTripStatus(trips[2], refDate)).toBe('completed');
  });

  test('filterTripsByStatus returns matching subset or all', () => {
    expect(filterTripsByStatus(trips, 'all', refDate)).toHaveLength(3);
    expect(filterTripsByStatus(trips, 'upcoming', refDate)).toEqual([trips[0]]);
    expect(filterTripsByStatus(trips, 'completed', refDate)).toEqual([trips[2]]);
  });

  test('computeDashboardMetrics aggregates budgets, expenses, and status counts', () => {
    const metrics = computeDashboardMetrics(trips, expenses, refDate);
    expect(metrics.tripCount).toBe(3);
    expect(metrics.expenseCount).toBe(2);
    expect(metrics.totalBudget).toBe(155000);
    expect(metrics.totalSpent).toBe(10000);
    expect(metrics.remainingBudget).toBe(145000);
    expect(metrics.utilizationPct).toBe(6);
    expect(metrics.statusCounts).toEqual({ upcoming: 1, active: 1, completed: 1 });
    expect(metrics.categoryTotals).toEqual({ Stay: 5000, Transport: 5000 });
  });

  test('formatInr formats Indian Rupee values', () => {
    expect(formatInr(42000)).toBe('₹42,000');
  });
});
