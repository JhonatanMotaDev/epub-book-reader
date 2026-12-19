import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App';

describe('App', () => {
  it('renders Margin. wordmark', () => {
    render(<App />);
    expect(screen.getByText('Margin.')).toBeInTheDocument();
  });
});
