import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import DistributionChart from './DistributionChart';

// Mock recharts
vi.mock('recharts', async () => {
  const OriginalRecharts = await vi.importActual('recharts');

  // We want to capture the data prop passed to ScatterChart since Scatter might not render fully in our mock environment
  // or we can just mock ScatterChart and capture its children's props
  const MockScatterChart = ({ children }) => {
    // Find the Scatter component among children
    let scatterData = null;
    React.Children.forEach(children, (child) => {
      if (child && child.type && child.type.name === 'Scatter' || (child && child.props && child.props.name === 'Propiedades')) {
        scatterData = child.props.data;
      }
    });

    return (
      <div data-testid="mock-scatter-chart" data-scatter-data={JSON.stringify(scatterData)}>
        {children}
      </div>
    );
  };

  const MockResponsiveContainer = ({ children }) => {
    return <div data-testid="mock-responsive-container">{children}</div>;
  };

  return {
    ...OriginalRecharts,
    ResponsiveContainer: MockResponsiveContainer,
    ScatterChart: MockScatterChart,
    Scatter: (props) => <div data-testid="mock-scatter" {...props} />
  };
});

describe('DistributionChart', () => {
  const mockProperties = [
    {
      id: 1,
      title: 'Casa en Santiago',
      area_m2: 200,
      price: 5000000,
      zone: 'Centro',
      opportunity_score: 85
    },
    {
      id: 2,
      title: 'Terreno en la Presa',
      area_m2: 1000,
      price: 2000000,
      zone: 'La Presa',
      opportunity_score: 92
    }
  ];

  it('renders correctly with given properties', () => {
    render(<DistributionChart properties={mockProperties} />);

    // Check if title is rendered
    expect(screen.getByText('Distribución de Mercado (Precio vs. Superficie)')).toBeInTheDocument();
  });

  it('transforms properties data correctly for the scatter chart', () => {
    render(<DistributionChart properties={mockProperties} />);

    // Find the mock scatter chart component
    const chartComponent = screen.getByTestId('mock-scatter-chart');

    // Parse the data prop it captured
    const scatterData = JSON.parse(chartComponent.getAttribute('data-scatter-data'));

    // Check that transformation was applied correctly
    expect(scatterData).toHaveLength(2);

    // Verify that the 'z' property was added and equals the 'opportunity_score'
    expect(scatterData[0].z).toBe(85);
    expect(scatterData[0].opportunity_score).toBe(85);

    expect(scatterData[1].z).toBe(92);
    expect(scatterData[1].opportunity_score).toBe(92);
  });

  it('handles empty properties array', () => {
    render(<DistributionChart properties={[]} />);

    const chartComponent = screen.getByTestId('mock-scatter-chart');
    const scatterData = JSON.parse(chartComponent.getAttribute('data-scatter-data'));

    expect(scatterData).toEqual([]);
  });
});
