import { describe, it, expect, vi, beforeAll } from 'vitest';

let render;
let fireEvent;
let MemoryRouter;
let AuthContext;
let LoginPage;

beforeAll(async () => {
  const rtl = await import('@testing-library/react');
  render = rtl.render;
  fireEvent = rtl.fireEvent;
  const router = await import('react-router-dom');
  MemoryRouter = router.MemoryRouter;
  const ctx = await import('../context/AuthContext');
  AuthContext = ctx.AuthContext;
  const page = await import('../pages/LoginPage');
  LoginPage = page.default;
});

function renderLogin(loginFn = vi.fn()) {
  return render(
    <AuthContext.Provider
      value={{
        user: null,
        token: null,
        isAuthenticated: false,
        initializing: false,
        login: loginFn,
        register: vi.fn(),
        logout: vi.fn(),
        updateUser: vi.fn(),
      }}
    >
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('LoginPage', () => {
  it('shows validation errors on empty submit', () => {
    const loginMock = vi.fn();
    const { getByRole, getByText } = renderLogin(loginMock);

    fireEvent.click(getByRole('button', { name: /sign in/i }));

    expect(getByText('Please enter a valid email address.')).toBeInTheDocument();
    expect(getByText('Password is required.')).toBeInTheDocument();
    expect(loginMock).not.toHaveBeenCalled();
  });

  it('fills patient and doctor demo credentials and toggles password visibility', () => {
    const { getByRole, getByLabelText } = renderLogin();

    const emailInput = getByLabelText(/email address/i);
    const passwordInput = getByLabelText(/^password$/i);

    fireEvent.click(getByRole('button', { name: /patient demo/i }));
    expect(emailInput.value).toBe('demo@sweety.health');
    expect(passwordInput.value).toBe('Password123!');

    fireEvent.click(getByRole('button', { name: /doctor demo/i }));
    expect(emailInput.value).toBe('doctor@sweety.health');
    expect(passwordInput.value).toBe('Password123!');

    expect(passwordInput.type).toBe('password');
    fireEvent.click(getByRole('button', { name: /show password/i }));
    expect(passwordInput.type).toBe('text');
  });
});
