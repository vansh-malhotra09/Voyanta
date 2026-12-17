import React from 'react';
import { render, screen } from '@testing-library/react';
import KpiCard from './KpiCard.jsx';

describe('KpiCard UI tests', () => {
  test('renders label, value, and optional hint', () => {
    render(<KpiCard label="Allocated Budget" value="₹42,000" hint="12% utilized" />);

    expect(screen.getByRole('article', { name: 'Allocated Budget' })).toBeInTheDocument();
    expect(screen.getByText('Allocated Budget')).toBeInTheDocument();
    expect(screen.getByText('₹42,000')).toBeInTheDocument();
    expect(screen.getByText('12% utilized')).toBeInTheDocument();
  });
});
