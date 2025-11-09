import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ManageUsersPage from '@/app/registrar/users/page';
import { apiFetch } from '@/app/lib/api';

jest.mock('@/app/lib/api', () => ({
  apiFetch: jest.fn(),
}));

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
  }),
}));

describe('ManageUsersPage', () => {
  const apiFetchMock = apiFetch as jest.Mock;

  beforeEach(() => {
    apiFetchMock.mockReset();
    localStorage.setItem(
      'sessionUser',
      JSON.stringify({ role: 'REGISTRAR', username: 'registrar', email: 'registrar@uvic.ca' }),
    );
    localStorage.setItem('token', 'dummy-token');
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('renders users returned from the API', async () => {
    apiFetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: [
          { id: 'user-1', username: 'alice', email: 'alice@uvic.ca', role: 'STAFF', blocked: false },
          { id: 'user-2', username: 'bob', email: 'bob@uvic.ca', role: 'REGISTRAR', blocked: true },
        ],
      }),
    });

    render(<ManageUsersPage />);

    expect(await screen.findByText('Manage Users')).toBeInTheDocument();
    expect(await screen.findByText('alice')).toBeInTheDocument();
    expect(screen.getByText('bob')).toBeInTheDocument();
    expect(apiFetchMock).toHaveBeenCalledWith(expect.stringContaining('/registrar/users'));
  });

  it('blocks a user and refreshes the list', async () => {
    const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {});

    apiFetchMock
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: [{ id: 'user-1', username: 'alice', email: 'alice@uvic.ca', role: 'STAFF', blocked: false }],
        }),
      })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ ok: true }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: [{ id: 'user-1', username: 'alice', email: 'alice@uvic.ca', role: 'STAFF', blocked: true }],
        }),
      });

    render(<ManageUsersPage />);

    const blockButton = await screen.findByRole('button', { name: /^block$/i });
    await userEvent.click(blockButton);

    const reasonInput = screen.getByLabelText(/reason/i);
    await userEvent.type(reasonInput, 'Policy violation');

    await userEvent.click(screen.getByRole('button', { name: /block user/i }));

    await waitFor(() => {
      expect(apiFetchMock).toHaveBeenCalledWith(expect.stringContaining('/registrar/users/user-1/block'), expect.any(Object));
    });

    await waitFor(() => {
      expect(screen.getByText('Blocked')).toBeInTheDocument();
    });

    expect(alertSpy).not.toHaveBeenCalled();
    alertSpy.mockRestore();
  });
});

