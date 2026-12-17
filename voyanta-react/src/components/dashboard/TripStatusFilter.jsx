import React from 'react';

const FILTERS = [
  { id: 'all', label: 'All Trips' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'active', label: 'Active' },
  { id: 'completed', label: 'Completed' }
];

/**
 * Memoized status filter bar. Expects a stable onChange callback (via useCallback).
 */
const TripStatusFilter = React.memo(function TripStatusFilter({ activeStatus, onChange, counts }) {
  return (
    <div className="filter-bar" role="group" aria-label="Filter trips by status" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {FILTERS.map(filter => {
        const isSelected = activeStatus === filter.id;
        const count = filter.id === 'all'
          ? (counts?.upcoming || 0) + (counts?.active || 0) + (counts?.completed || 0)
          : counts?.[filter.id] || 0;

        return (
          <button
            key={filter.id}
            type="button"
            className={`btn ${isSelected ? 'btn-primary' : 'btn-ghost'}`}
            aria-pressed={isSelected}
            onClick={() => onChange(filter.id)}
          >
            {filter.label} ({count})
          </button>
        );
      })}
    </div>
  );
});

export default TripStatusFilter;
