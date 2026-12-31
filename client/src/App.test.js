import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { act } from 'react';
import Login from './pages/Login';
import AdminLogin from './pages/AdminLogin';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const mockJoinAsPassenger = jest.fn();
const mockLoginAsAdmin = jest.fn();

jest.mock('./context/AuthContext', () => ({
  useAuth: () => ({
    login: jest.fn(),
    loginAsAdmin: mockLoginAsAdmin,
    joinAsPassenger: mockJoinAsPassenger,
    logout: jest.fn(),
    user: null,
    loading: false,
  }),
}));

test('renders login form', () => {
  render(
    <MemoryRouter>
      <Login />
    </MemoryRouter>
  );
  expect(screen.getByRole('heading', { name: /login/i })).toBeInTheDocument();
});

test('joins a passenger as a guest with only their name', async () => {
  mockJoinAsPassenger.mockResolvedValueOnce({});
  render(
    <MemoryRouter>
      <Login />
    </MemoryRouter>
  );

  await act(async () => {
    fireEvent.change(screen.getByLabelText(/your name/i), {
      target: { value: '  Alex Morgan  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: /join as guest/i }));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  await waitFor(() => {
    expect(mockJoinAsPassenger).toHaveBeenCalledWith('Alex Morgan');
  });
  expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
});

test('admin login has no guest access option', () => {
  render(
    <MemoryRouter>
      <AdminLogin />
    </MemoryRouter>
  );

  expect(screen.getByLabelText(/admin email/i)).toBeRequired();
  expect(screen.getByLabelText(/admin password/i)).toBeRequired();
  expect(screen.getByRole('button', { name: /admin login/i })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /guest/i })).not.toBeInTheDocument();
});

test('admin login redirects to the admin dashboard after authentication', async () => {
  mockLoginAsAdmin.mockResolvedValueOnce({});
  render(
    <MemoryRouter initialEntries={['/admin-login']}>
      <Routes>
        <Route path="/admin-login" element={<AdminLogin />} />
        <Route path="/admin" element={<h1>Admin dashboard</h1>} />
      </Routes>
    </MemoryRouter>
  );

  fireEvent.change(screen.getByLabelText(/admin email/i), {
    target: { value: 'admin@example.com' },
  });
  fireEvent.change(screen.getByLabelText(/admin password/i), {
    target: { value: 'secret' },
  });
  fireEvent.click(screen.getByRole('button', { name: /admin login/i }));

  expect(await screen.findByRole('heading', { name: /admin dashboard/i }))
    .toBeInTheDocument();
});
