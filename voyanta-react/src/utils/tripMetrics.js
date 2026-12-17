/**
 * Pure business-logic helpers for Voyanta trip & budget analytics.
 */

export function getTripStatus(trip, referenceDate = new Date()) {
  if (!trip || !trip.startDate || !trip.endDate) return 'upcoming';
  const today = referenceDate.toISOString().slice(0, 10);
  if (trip.endDate < today) return 'completed';
  if (trip.startDate <= today && trip.endDate >= today) return 'active';
  return 'upcoming';
}

export function filterTripsByStatus(trips = [], status = 'all', referenceDate = new Date()) {
  if (status === 'all') return trips;
  return trips.filter(trip => getTripStatus(trip, referenceDate) === status);
}

export function computeDashboardMetrics(trips = [], expenses = [], referenceDate = new Date()) {
  const tripIds = new Set(trips.map(t => String(t.id)));
  const relevantExpenses = expenses.filter(e => tripIds.has(String(e.tripId)));

  const totalBudget = trips.reduce((sum, t) => sum + Number(t.budget || 0), 0);
  const totalSpent = relevantExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const remainingBudget = totalBudget - totalSpent;
  const utilizationPct = totalBudget > 0 ? Math.min(100, Math.round((totalSpent / totalBudget) * 100)) : 0;

  const statusCounts = trips.reduce(
    (acc, t) => {
      const s = getTripStatus(t, referenceDate);
      acc[s] = (acc[s] || 0) + 1;
      return acc;
    },
    { upcoming: 0, active: 0, completed: 0 }
  );

  const categoryTotals = relevantExpenses.reduce((acc, e) => {
    const cat = e.category || 'Other';
    acc[cat] = (acc[cat] || 0) + Number(e.amount || 0);
    return acc;
  }, {});

  return {
    tripCount: trips.length,
    expenseCount: relevantExpenses.length,
    totalBudget,
    totalSpent,
    remainingBudget,
    utilizationPct,
    statusCounts,
    categoryTotals
  };
}

export function formatInr(amount) {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN')}`;
}
