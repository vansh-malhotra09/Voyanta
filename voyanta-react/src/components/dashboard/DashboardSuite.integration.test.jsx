import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DashboardSuite from './DashboardSuite.jsx';

describe('DashboardSuite integration tests', () => {
  const sampleTrips = [
    { id: 't1', title: 'Jaipur', startDate: '2099-01-10', endDate: '2099-01-15', budget: 40000 },
    { id: 't2', title: 'Prague', startDate: '2020-01-10', endDate: '2020-01-15', budget: 60000 }
  ];
  const sampleExpenses = [
    { id: 'e1', tripId: 't1', amount: 5000, category: 'Stay' },
    { id: 'e2', tripId: 't2', amount: 15000, category: 'Stay' }
  ];

  test('loads DBMS summary and updates KPI cards when filtering by trip status', async () => {
    const user = userEvent.setup();
    const mockFetchSummary = jest.fn().mockResolvedValue({
      engine: 'SQLite 3 (Relational DBMS)',
      tables: { users: 1, trips: 2, expenses: 2, packing_items: 0, todos: 0, notes: 0 }
    });

    render(
      <DashboardSuite
        initialTrips={sampleTrips}
        initialExpenses={sampleExpenses}
        fetchSummary={mockFetchSummary}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('dbms-connection-badge')).toHaveTextContent('SQLite Connected');
    });

    const budgetCard = screen.getByRole('article', { name: 'Allocated Budget' });
    expect(budgetCard).toHaveTextContent('₹1,00,000');

    await user.click(screen.getByRole('button', { name: /Upcoming/i }));
    expect(budgetCard).toHaveTextContent('₹40,000');
    expect(screen.getByRole('article', { name: 'Recorded Expenses' })).toHaveTextContent('₹5,000');

    await user.click(screen.getByRole('button', { name: /Completed/i }));
    expect(budgetCard).toHaveTextContent('₹60,000');
  });
});
