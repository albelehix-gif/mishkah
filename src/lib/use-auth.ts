// Accounts are disabled in this app. These stubs keep call sites compiling.
export function useUser() {
  return { user: null as null | { id: string; email: string | null }, loading: false };
}
