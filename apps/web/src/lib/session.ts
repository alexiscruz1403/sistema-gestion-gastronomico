'use client';

import { type AuthResponse, type AuthUser, type LoginInput } from '@gastro/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, refreshSession, setAccessToken } from './api-client';

export const SESSION_KEY = ['session'] as const;

/** Usuario actual. Al cargar la página recupera el access token con la cookie de refresh. */
export function useSession() {
  return useQuery<AuthUser | null>({
    queryKey: SESSION_KEY,
    queryFn: async () => (await refreshSession())?.user ?? null,
    staleTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export function useLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: LoginInput) =>
      api<AuthResponse>('/auth/login', { method: 'POST', body: input, auth: false }),
    onSuccess: (data) => {
      setAccessToken(data.accessToken);
      qc.setQueryData(SESSION_KEY, data.user);
    },
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>('/auth/logout', { method: 'POST', auth: false }),
    onSettled: () => {
      setAccessToken(null);
      qc.setQueryData(SESSION_KEY, null);
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== SESSION_KEY[0] });
    },
  });
}
