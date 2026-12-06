'use client';

import {
  type DiningArea,
  type DiningTable,
  type TableInput,
  type TableUpdate,
} from '@gastro/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api-client';

export const floorKeys = {
  areas: (branchId: string) => ['floor', 'areas', branchId] as const,
};

export function useAreas(branchId: string | undefined) {
  return useQuery({
    queryKey: floorKeys.areas(branchId ?? '-'),
    queryFn: () => api<DiningArea[]>(`/branches/${branchId}/areas`),
    enabled: Boolean(branchId),
  });
}

function useFloorMutation<TVars, TResult>(fn: (vars: TVars) => Promise<TResult>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSettled: () => qc.invalidateQueries({ queryKey: ['floor'] }),
  });
}

export function useCreateArea(branchId: string) {
  return useFloorMutation((name: string) =>
    api<DiningArea>(`/branches/${branchId}/areas`, { method: 'POST', body: { name } }),
  );
}

export function useSaveTable() {
  return useFloorMutation(
    ({ id, areaId, ...body }: (TableInput | TableUpdate) & { id?: string; areaId: string }) =>
      id
        ? api<DiningTable>(`/tables/${id}`, { method: 'PATCH', body })
        : api<DiningTable>(`/areas/${areaId}/tables`, { method: 'POST', body }),
  );
}

export function useDeleteTable() {
  return useFloorMutation((id: string) => api<void>(`/tables/${id}`, { method: 'DELETE' }));
}

export function useRegenerateQr() {
  return useFloorMutation((id: string) =>
    api<DiningTable>(`/tables/${id}/qr/regenerate`, { method: 'POST' }),
  );
}
