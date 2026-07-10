import React from 'react';
import { render, screen } from '@testing-library/react';
import MarketIntel from './MarketIntel';
import { vi } from 'vitest';
import propertiesData from '../data/properties.json';

// Mock the child components
vi.mock('../components/SummaryCards', () => ({
  default: vi.fn(({ properties }) => (
    <div data-testid="mock-summary-cards" data-properties={JSON.stringify(properties)}>
      Mock Summary Cards
    </div>
  )),
}));

vi.mock('../components/DistributionChart', () => ({
  default: vi.fn(({ properties }) => (
    <div data-testid="mock-distribution-chart" data-properties={JSON.stringify(properties)}>
      Mock Distribution Chart
    </div>
  )),
}));

vi.mock('../components/MarketGrid', () => ({
  default: vi.fn(({ properties }) => (
    <div data-testid="mock-market-grid" data-properties={JSON.stringify(properties)}>
      Mock Market Grid
    </div>
  )),
}));

// Mock the properties data to have a deterministic test
vi.mock('../data/properties.json', () => ({
  default: [
    { id: 1, title: 'Property 1' },
    { id: 2, title: 'Property 2' },
  ],
}));

describe('MarketIntel Component', () => {
  it('renders without crashing', () => {
    render(<MarketIntel />);

    // Header texts
    expect(screen.getByRole('heading', { name: /overview de mercado/i })).toBeInTheDocument();
    expect(screen.getByText(/análisis de rentas en santiago/i)).toBeInTheDocument();

    // Export Button
    expect(screen.getByRole('button', { name: "Exportar Reporte" })).toBeInTheDocument();
  });

  it('renders the child components with properties data', () => {
    render(<MarketIntel />);

    // Verify child components are rendered
    const summaryCards = screen.getByTestId('mock-summary-cards');
    const distributionChart = screen.getByTestId('mock-distribution-chart');
    const marketGrid = screen.getByTestId('mock-market-grid');

    expect(summaryCards).toBeInTheDocument();
    expect(distributionChart).toBeInTheDocument();
    expect(marketGrid).toBeInTheDocument();

    // Verify properties data is passed as props correctly
    const expectedData = JSON.stringify([
      { id: 1, title: 'Property 1' },
      { id: 2, title: 'Property 2' },
    ]);

    expect(summaryCards).toHaveAttribute('data-properties', expectedData);
    expect(distributionChart).toHaveAttribute('data-properties', expectedData);
    expect(marketGrid).toHaveAttribute('data-properties', expectedData);
  });
});
