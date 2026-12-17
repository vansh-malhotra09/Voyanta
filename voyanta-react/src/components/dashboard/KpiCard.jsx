import React from 'react';

/**
 * Memoized KPI metric card to avoid unnecessary re-renders when sibling metrics change.
 */
const KpiCard = React.memo(function KpiCard({ label, value, hint, accent }) {
  return (
    <article className="card kpi-card" aria-label={label}>
      <span className="subtle" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
        {label}
      </span>
      <strong
        style={{
          display: 'block',
          fontSize: '1.55rem',
          marginTop: 4,
          color: accent || 'inherit'
        }}
      >
        {value}
      </strong>
      {hint ? (
        <span className="hint" style={{ display: 'block', marginTop: 4, fontSize: '0.78rem' }}>
          {hint}
        </span>
      ) : null}
    </article>
  );
});

export default KpiCard;
