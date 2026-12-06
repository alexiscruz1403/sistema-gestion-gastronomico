'use client';

import {
  type CreatedPublicOrder,
  type OrderDetail,
  type OrderItemInput,
  type OrderListQuery,
  type OrderStatus,
  type OrderSummary,
  type Paginated,
  type PublicMenu,
  type PublicOrder,
  type PublicOrderInput,
  type StaffOrderInput,
} from '@gastro/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api-client';

/**
 * Pedidos. Hasta que llegue el tiempo real (etapa 3), las vistas operativas se refrescan solas
 * cada pocos segundos.
 */
export const OPS_REFRESH_MS = 10_000;
export const TRACKING_REFRESH_MS = 5_000;

export const orderKeys = {
  all: ['orders'] as const,
  list: (branchId: string, query: OrderListQuery) => ['orders', 'list', branchId, query] as const,
  detail: (id: string) => ['orders', 'detail', id] as const,
  tracking: (token: string) => ['tracking', token] as const,
  staffMenu: (branchId: string) => ['staff-menu', branchId] as const,
};

function toSearch(query: OrderListQuery): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== '') params.set(k, String(v));
  }
  const s = params.toString();
  return s ? `?${s}` : '';
}

export function useBranchOrders(
  branchId: string | undefined,
  query: OrderListQuery,
  { live = false }: { live?: boolean } = {},
) {
  return useQuery({
    queryKey: orderKeys.list(branchId ?? '-', query),
    queryFn: () => api<Paginated<OrderSummary>>(`/branches/${branchId}/orders${toSearch(query)}`),
    enabled: Boolean(branchId),
    placeholderData: keepPreviousData,
    refetchInterval: live ? OPS_REFRESH_MS : false,
  });
}

export function useOrder(id: string | null | undefined, { live = false } = {}) {
  return useQuery({
    queryKey: orderKeys.detail(id ?? '-'),
    queryFn: () => api<OrderDetail>(`/orders/${id}`),
    enabled: Boolean(id),
    refetchInterval: live ? OPS_REFRESH_MS : false,
  });
}

/** Carta completa de la sucursal, con lo no disponible, para el mostrador y las modificaciones. */
export function useStaffMenu(branchId: string | undefined) {
  return useQuery({
    queryKey: orderKeys.staffMenu(branchId ?? '-'),
    queryFn: () => api<PublicMenu>(`/branches/${branchId}/menu`),
    enabled: Boolean(branchId),
  });
}

/** Toda mutación de pedidos deja el detalle actualizado y refresca las listas. */
function useOrderMutation<TVars>(fn: (vars: TVars) => Promise<OrderDetail>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (order) => qc.setQueryData(orderKeys.detail(order.id), order),
    onSettled: () => qc.invalidateQueries({ queryKey: ['orders', 'list'] }),
  });
}

export function useChangeStatus() {
  return useOrderMutation(({ id, status }: { id: string; status: OrderStatus }) =>
    api<OrderDetail>(`/orders/${id}/status`, { method: 'PATCH', body: { status } }),
  );
}

export function useCancelOrder() {
  return useOrderMutation(({ id, reason }: { id: string; reason: string }) =>
    api<OrderDetail>(`/orders/${id}/cancel`, { method: 'POST', body: { reason } }),
  );
}

export function useUpdateItems() {
  return useOrderMutation(({ id, items }: { id: string; items: OrderItemInput[] }) =>
    api<OrderDetail>(`/orders/${id}/items`, { method: 'PATCH', body: { items } }),
  );
}

export function useCreateStaffOrder(branchId: string | undefined) {
  return useOrderMutation((input: StaffOrderInput) =>
    api<OrderDetail>(`/branches/${branchId}/orders`, { method: 'POST', body: input }),
  );
}

// ── Cliente (sin login) ──────────────────────────────────────────────────

export function usePlaceOrder() {
  return useMutation({
    mutationFn: (input: PublicOrderInput) =>
      api<CreatedPublicOrder>('/public/orders', { method: 'POST', body: input, auth: false }),
  });
}

export function useTracking(token: string) {
  return useQuery({
    queryKey: orderKeys.tracking(token),
    queryFn: () => api<PublicOrder>(`/public/orders/${token}`, { auth: false }),
    refetchInterval: (q) => {
      const status = q.state.data?.status;
      return status === 'DELIVERED' || status === 'CANCELLED' ? false : TRACKING_REFRESH_MS;
    },
    retry: (count, error) =>
      !(error instanceof Error && 'status' in error && error.status === 404) && count < 2,
  });
}

export function useCancelTracking(token: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api<PublicOrder>(`/public/orders/${token}/cancel`, { method: 'POST', auth: false }),
    onSuccess: (order) => qc.setQueryData(orderKeys.tracking(token), order),
  });
}
