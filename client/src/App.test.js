import { render, screen } from '@testing-library/react';
import Login from './pages/Login';
import { MemoryRouter } from 'react-router-dom';

jest.mock('./context/AuthContext', () => ({
  useAuth: () => ({ login: jest.fn(), user: null, loading: false }),
}));

test('renders login form', () => {
  render(
    <MemoryRouter>
      <Login />
    </MemoryRouter>
  );
  expect(screen.getByRole('heading', { name: /login/i })).toBeInTheDocument();
});
