import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DbmsStatusPanel from './DbmsStatusPanel.jsx';

describe('DbmsStatusPanel UI tests', () => {
  test('renders offline fallback state when summary is null', () => {
    render(<DbmsStatusPanel summary={null} loading={false} onRefresh={jest.fn()} />);

    expect(screen.getByText('LocalStorage Fallback Mode')).toBeInTheDocument();
    expect(screen.getByTestId('dbms-connection-badge')).toHaveTextContent('Offline Cache');
    expect(screen.queryByTestId('dbms-table-counts')).not.toBeInTheDocument();
  });

  test('renders connected SQLite table counts and triggers refresh', async () => {
    const user = userEvent.setup();
    const onRefresh = jest.fn();
    const summary = {
      engine: 'SQLite 3 (Relational DBMS)',
      tables: { users: 1, trips: 3, expenses: 4 }
    };

    render(<DbmsStatusPanel summary={summary} loading={false} onRefresh={onRefresh} />);

    expect(screen.getByText('SQLite 3 (Relational DBMS)')).toBeInTheDocument();
    expect(screen.getByTestId('dbms-connection-badge')).toHaveTextContent('SQLite Connected');
    expect(screen.getByText('3 rows')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Refresh DB' }));
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });
});
