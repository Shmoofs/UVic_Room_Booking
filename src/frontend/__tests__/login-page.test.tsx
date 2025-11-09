import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginPage from '@/app/login/page';

describe('LoginPage', () => {
  const originalLocationDescriptor = Object.getOwnPropertyDescriptor(window, 'location');

  beforeEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(() => {
    if (originalLocationDescriptor) {
      Object.defineProperty(window, 'location', originalLocationDescriptor);
    }
  });

  const mockFetch = ({ ok = true, status = 200, body }: { ok?: boolean; status?: number; body?: any }) => {
    const payload = body ?? {};

    global.fetch = jest.fn().mockResolvedValue({
      ok,
      status,
      statusText: ok ? 'OK' : 'Error',
      headers: new Headers(),
      url: '',
      redirected: false,
      type: 'basic',
      body: null,
      bodyUsed: false,
      clone() {
        return this;
      },
      arrayBuffer: async () => new ArrayBuffer(0),
      blob: async () => new Blob(),
      formData: async () => new FormData(),
      text: async () => (typeof payload === 'string' ? payload : JSON.stringify(payload)),
      json: async () => (typeof payload === 'string' ? JSON.parse(payload) : payload),
    } as Response);
  };

  const submitCredentials = async (username: string, password: string) => {
    const user = userEvent.setup();

    render(<LoginPage />);
    await user.type(screen.getByLabelText(/username/i), username);
    await user.type(screen.getByLabelText(/password/i), password);
    await user.click(screen.getByRole('button', { name: /sign in/i }));
  };

  it('renders login form inputs and button', () => {
    render(<LoginPage />);

    expect(screen.getByRole('heading', { name: /log in to your account/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/username/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  it('shows an error when the API responds with an error message', async () => {
    mockFetch({ ok: false, status: 401, body: { message: 'Invalid credentials' } });

    await submitCredentials('admin', 'wrong-password');

    expect(await screen.findByText(/invalid credentials/i)).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/auth/login'), expect.any(Object));
  });

  it('stores token and redirects on successful login', async () => {
    const setItemSpy = jest.spyOn(window.localStorage.__proto__, 'setItem');
    let redirectedTo = '';

    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        href: '',
        set assign(value: string) {
          redirectedTo = value;
        },
      },
    });

    Object.defineProperty(window.location, 'href', {
      configurable: true,
      get() {
        return redirectedTo;
      },
      set(value) {
        redirectedTo = value;
      },
    });

    mockFetch({
      ok: true,
      body: {
        user: { role: 'STAFF', username: 'staff', email: 'staff@uvic.ca' },
        token: 'test-token',
      },
    });

    await submitCredentials('staff', 'staff123');

    await waitFor(() => {
      expect(setItemSpy).toHaveBeenCalledWith('token', 'test-token');
      expect(setItemSpy).toHaveBeenCalledWith(
        'sessionUser',
        JSON.stringify({ role: 'STAFF', username: 'staff', email: 'staff@uvic.ca' }),
      );
      expect(window.location.href).toBe('/dashboard/bookings');
    });
  });
});

