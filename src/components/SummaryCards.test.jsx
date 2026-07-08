import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import SummaryCards from './SummaryCards';

describe('SummaryCards', () => {
  const mockProperties = [
    { price: 10000, area_m2: 100, opportunity_score: 90 },
    { price: 20000, area_m2: 100, opportunity_score: 80 }
  ];

  it('renders correctly with valid properties', () => {
    render(<SummaryCards properties={mockProperties} />);

    // totalListings = 2
    expect(screen.getByText('Propiedades Analizadas')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();

    // avgPrice = (10000 + 20000) / 2 = 15000
    expect(screen.getByText('Precio Renta Promedio')).toBeInTheDocument();
    // Use string matching or regex for the formatted currency
    expect(screen.getByText(/\$15,000\.00/i)).toBeInTheDocument();

    // totalM2 = 200. avgPriceM2 = (15000 * 2) / 200 = 150
    expect(screen.getByText('Rentabilidad Promedio ($/m²)')).toBeInTheDocument();
    expect(screen.getByText(/\$150\.00/i)).toBeInTheDocument();

    // Oportunidades = 1
    expect(screen.getByText('Oportunidades (Score > 85)')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
  });

  it('handles empty properties array without crashing', () => {
    render(<SummaryCards properties={[]} />);

    expect(screen.getByText('Propiedades Analizadas')).toBeInTheDocument();
    expect(screen.getAllByText('0').length).toBeGreaterThan(0);

    expect(screen.getByText('Precio Renta Promedio')).toBeInTheDocument();
    expect(screen.getAllByText(/\$0\.00/i).length).toBeGreaterThan(0);

    expect(screen.getByText('Rentabilidad Promedio ($/m²)')).toBeInTheDocument();

    expect(screen.getByText('Oportunidades (Score > 85)')).toBeInTheDocument();
  });
});
