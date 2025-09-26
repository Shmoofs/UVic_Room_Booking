export const isAuthenticated = (): boolean => {
  if (typeof window === 'undefined') return false;
  return !!localStorage.getItem('user');
};

export const signIn = (username: string): void => {
  localStorage.setItem('user', username);
};

export const signOut = (): void => {
  localStorage.removeItem('user');
};
