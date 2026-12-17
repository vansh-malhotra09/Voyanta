import React from 'react';

/**
 * Memoized SQLite DBMS status and table row-count panel.
 */
const DbmsStatusPanel = React.memo(function DbmsStatusPanel({ summary, loading, onRefresh }) {
  const isConnected = Boolean(summary && summary.tables);
  const tables = summary?.tables || {};

  return (
    <section className="card dbms-panel" aria-label="SQLite DBMS Status">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <span className="eyebrow">Relational DBMS</span>
          <h3 style={{ margin: '4px 0 2px' }}>
            {isConnected ? summary.engine : 'LocalStorage Fallback Mode'}
          </h3>
          <p className="subtle" style={{ margin: 0, fontSize: '0.85rem' }}>
            {isConnected
              ? 'Connected to Express + SQLite 3 with foreign-key constraints enabled.'
              : 'Backend API offline — using browser localStorage cache.'}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            className={`badge ${isConnected ? 'badge-active' : 'badge-upcoming'}`}
            data-testid="dbms-connection-badge"
          >
            {loading ? 'Checking…' : isConnected ? 'SQLite Connected' : 'Offline Cache'}
          </span>
          <button type="button" className="btn btn-ghost" onClick={onRefresh} disabled={loading}>
            Refresh DB
          </button>
        </div>
      </div>

      {isConnected ? (
        <div
          className="panel-grid grid-3"
          style={{ marginTop: 14, gap: 10 }}
          data-testid="dbms-table-counts"
        >
          {Object.entries(tables).map(([tableName, rowCount]) => (
            <div
              key={tableName}
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                border: '1px solid var(--border, rgba(128,128,128,0.2))'
              }}
            >
              <div className="subtle" style={{ fontSize: '0.78rem', fontFamily: 'JetBrains Mono, monospace' }}>
                {tableName}
              </div>
              <strong style={{ fontSize: '1.1rem' }}>{rowCount} rows</strong>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
});

export default DbmsStatusPanel;
