/**
 * Wrapper around fetch that automatically includes Authorization header
 * from localStorage token if present.
 */
export async function apiFetch(input: RequestInfo, init: RequestInit = {}) {
  // read token saved at login
  const token =
    typeof window !== "undefined" ? localStorage.getItem("token") : null;

  // build headers without clobbering caller headers
  const headers = new Headers(init.headers || {});
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (!headers.has("Accept")) headers.set("Accept", "application/json");

  const res = await fetch(input, {
    ...init,
    headers,
  });

  return res;
}
