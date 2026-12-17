import React, { useState, useEffect, useMemo, useCallback } from 'react';
import KpiCard from './KpiCard.jsx';
import TripStatusFilter from './TripStatusFilter.jsx';
import DbmsStatusPanel from './DbmsStatusPanel.jsx';
import { fetchDbSummary } from '../../services/dbClient.js';
import {
  computeDashboardMetrics,
  filterTripsByStatus,
  formatInr
} from '../../utils/tripMetrics.js';

function readStoredArray(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Tested Dashboard Component Set:
 * Demonstrates memoization (React.memo, useMemo, useCallback),
 * controlled re-renders, and live SQLite DBMS integration.
 */
export default function DashboardSuite({ initialTrips, initialExpenses, fetchSummary = fetchDbSummary }) {
  const [trips, setTrips] = useState(() => initialTrips ?? readStoredArray('voyanta_trips'));
  const [expenses, setExpenses] = useState(() => initialExpenses ?? readStoredArray('voyanta_expenses'));
  const [statusFilter, setStatusFilter] = useState('all');
  const [dbSummary, setDbSummary] = useState(null);
  const [loadingDb, setLoadingDb] = useState(false);

  const loadSummary = useCallback(async () => {
    setLoadingDb(true);
    const data = await fetchSummary();
    setDbSummary(data);
    setLoadingDb(false);
  }, [fetchSummary]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    if (initialTrips !== undefined && initialExpenses !== undefined) return undefined;

    const handleDbChange = () => {
      setTrips(readStoredArray('voyanta_trips'));
      setExpenses(readStoredArray('voyanta_expenses'));
      loadSummary();
    };

    window.addEventListener('voyanta:db-changed', handleDbChange);
    return () => window.removeEventListener('voyanta:db-changed', handleDbChange);
  }, [initialTrips, initialExpenses, loadSummary]);

  const handleFilterChange = useCallback(nextStatus => {
    setStatusFilter(nextStatus);
  }, []);

  const allMetrics = useMemo(() => computeDashboardMetrics(trips, expenses), [trips, expenses]);

  const filteredTrips = useMemo(
    () => filterTripsByStatus(trips, statusFilter),
    [trips, statusFilter]
  );

  const filteredMetrics = useMemo(
    () => computeDashboardMetrics(filteredTrips, expenses),
    [filteredTrips, expenses]
  );

  return (
    <div className="dashboard-suite" style={{ display: 'grid', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <span className="eyebrow">React Dashboard Suite</span>
          <h2 style={{ margin: '4px 0 0' }}>Live Trip &amp; DBMS Analytics</h2>
        </div>
        <TripStatusFilter
          activeStatus={statusFilter}
          onChange={handleFilterChange}
          counts={allMetrics.statusCounts}
        />
      </div>

      <div className="panel-grid grid-3" style={{ gap: 14 }}>
        <KpiCard
          label="Filtered Trips"
          value={String(filteredMetrics.tripCount)}
          hint={`${allMetrics.tripCount} total in database`}
        />
        <KpiCard
          label="Allocated Budget"
          value={formatInr(filteredMetrics.totalBudget)}
          hint={`${filteredMetrics.utilizationPct}% utilized`}
        />
        <KpiCard
          label="Recorded Expenses"
          value={formatInr(filteredMetrics.totalSpent)}
          hint={`${filteredMetrics.expenseCount} expense entries`}
        />
      </div>

      <DbmsStatusPanel
        summary={dbSummary}
        loading={loadingDb}
        onRefresh={loadSummary}
      />
    </div>
  );
}
