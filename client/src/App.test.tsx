import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import App from './App.tsx';

describe('App', () => {
  it('renders the Hello World page', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Expense Tracker' })).toBeInTheDocument();
    expect(screen.getByText(/Hello World/)).toBeInTheDocument();
  });
});
