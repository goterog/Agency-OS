import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import AgentCard from './AgentCard';

// Mock Lucide icons
vi.mock('lucide-react', () => ({
  Power: () => <div data-testid="power-icon" />,
  Terminal: () => <div data-testid="terminal-icon" />,
  Activity: () => <div data-testid="activity-icon" />
}));

describe('AgentCard Status Toggle', () => {
  const defaultProps = {
    name: 'Test Agent',
    role: 'Tester',
    icon: () => <div data-testid="mock-icon" />,
    color: '#000000'
  };

  it('renders with default initialStatus (idle)', () => {
    render(<AgentCard {...defaultProps} />);

    // Default status is 'idle'
    expect(screen.getByText('En Espera (Standby)')).toBeInTheDocument();

    const toggleButton = screen.getByTitle('Cambiar Estado');
    expect(toggleButton).toBeInTheDocument();
  });

  it('toggles status from idle to working when button is clicked', () => {
    render(<AgentCard {...defaultProps} />);

    const toggleButton = screen.getByTitle('Cambiar Estado');

    // Initial status 'idle'
    expect(screen.getByText('En Espera (Standby)')).toBeInTheDocument();

    // Click toggle button
    fireEvent.click(toggleButton);

    // Status should be 'working'
    expect(screen.getByText('Analizando Dataset...')).toBeInTheDocument();
    expect(screen.getByText(/Ejecutando ciclo de evaluación/)).toBeInTheDocument();
    expect(screen.queryByText('En Espera (Standby)')).not.toBeInTheDocument();
  });

  it('toggles status from working to idle when button is clicked', () => {
    render(<AgentCard {...defaultProps} initialStatus="working" />);

    const toggleButton = screen.getByTitle('Cambiar Estado');

    // Initial status 'working'
    expect(screen.getByText('Analizando Dataset...')).toBeInTheDocument();

    // Click toggle button
    fireEvent.click(toggleButton);

    // Status should be 'idle'
    expect(screen.getByText('En Espera (Standby)')).toBeInTheDocument();
    expect(screen.queryByText('Analizando Dataset...')).not.toBeInTheDocument();
  });

  it('toggles status from offline to idle when button is clicked', () => {
    render(<AgentCard {...defaultProps} initialStatus="offline" />);

    const toggleButton = screen.getByTitle('Activar Agente');

    // Initial status 'offline'
    expect(screen.getByText('Desconectado')).toBeInTheDocument();

    // Click toggle button
    fireEvent.click(toggleButton);

    // Status should be 'idle'
    expect(screen.getByText('En Espera (Standby)')).toBeInTheDocument();
    expect(screen.queryByText('Desconectado')).not.toBeInTheDocument();
  });
});
