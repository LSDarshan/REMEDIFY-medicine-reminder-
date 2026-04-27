import { render, screen } from '@testing-library/react';
import App from './App';

test('renders medicine reminder title', () => {
  render(<App />);
  expect(screen.getByText(/medicine reminder/i)).toBeInTheDocument();
});
