import { apiFetch, type ApiResponse } from '@/lib/api/client';
import type {
  CreateOpenGameInput,
  JoinOpenGameInput,
  OpenGameDetail,
  OpenGameStatus,
  OpenGameSummary,
  OwnerOpenGame,
  SkillLevel,
  UpdateOpenGameInput,
} from '@/types/opengame';

export async function listOpenGames(filters?: {
  sport?: string;
  city?: string;
  skillLevel?: SkillLevel | '';
}): Promise<ApiResponse<OpenGameSummary[]>> {
  const params = new URLSearchParams();
  if (filters?.sport) params.set('sport', filters.sport);
  if (filters?.city) params.set('city', filters.city);
  if (filters?.skillLevel) params.set('skillLevel', filters.skillLevel);
  const qs = params.toString();
  return apiFetch<OpenGameSummary[]>(`/api/v1/open-games${qs ? `?${qs}` : ''}`);
}

export async function fetchMyOpenGames(): Promise<ApiResponse<OpenGameSummary[]>> {
  return apiFetch<OpenGameSummary[]>('/api/v1/open-games/my');
}

export async function fetchOpenGameByBookingId(
  bookingId: string
): Promise<ApiResponse<OpenGameSummary | undefined>> {
  return apiFetch<OpenGameSummary | undefined>(`/api/v1/open-games/by-booking/${bookingId}`);
}

export async function fetchOpenGameDetail(gameId: string): Promise<ApiResponse<OpenGameDetail>> {
  return apiFetch<OpenGameDetail>(`/api/v1/open-games/${gameId}`);
}

export async function createOpenGame(
  payload: CreateOpenGameInput
): Promise<ApiResponse<OpenGameDetail>> {
  return apiFetch<OpenGameDetail>('/api/v1/open-games', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateOpenGame(
  gameId: string,
  payload: UpdateOpenGameInput
): Promise<ApiResponse<OpenGameDetail>> {
  return apiFetch<OpenGameDetail>(`/api/v1/open-games/${gameId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function joinOpenGame(
  gameId: string,
  payload: JoinOpenGameInput
): Promise<ApiResponse<OpenGameDetail>> {
  return apiFetch<OpenGameDetail>(`/api/v1/open-games/${gameId}/join`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function decideOpenGameParticipant(
  gameId: string,
  participantId: string,
  approve: boolean
): Promise<ApiResponse<OpenGameDetail>> {
  return apiFetch<OpenGameDetail>(
    `/api/v1/open-games/${gameId}/participants/${participantId}/decision`,
    {
      method: 'POST',
      body: JSON.stringify({ approve }),
    }
  );
}

export async function withdrawFromOpenGame(gameId: string): Promise<ApiResponse<OpenGameDetail>> {
  return apiFetch<OpenGameDetail>(`/api/v1/open-games/${gameId}/withdraw`, {
    method: 'POST',
  });
}

export async function cancelOpenGame(gameId: string): Promise<ApiResponse<OpenGameDetail>> {
  return apiFetch<OpenGameDetail>(`/api/v1/open-games/${gameId}/cancel`, {
    method: 'POST',
  });
}

export async function postOpenGameMessage(
  gameId: string,
  message: string
): Promise<ApiResponse<OpenGameDetail>> {
  return apiFetch<OpenGameDetail>(`/api/v1/open-games/${gameId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ message }),
  });
}

export async function fetchTenantOpenGames(
  tenantId: string
): Promise<ApiResponse<OwnerOpenGame[]>> {
  return apiFetch<OwnerOpenGame[]>(`/api/v1/tenants/${tenantId}/open-games`);
}

export async function fetchTenantOpenGameDetail(
  tenantId: string,
  gameId: string
): Promise<ApiResponse<OpenGameDetail>> {
  return apiFetch<OpenGameDetail>(`/api/v1/tenants/${tenantId}/open-games/${gameId}`);
}

export async function updateTenantOpenGameStatus(
  tenantId: string,
  gameId: string,
  status: OpenGameStatus,
  reason?: string
): Promise<ApiResponse<OpenGameDetail>> {
  return apiFetch<OpenGameDetail>(`/api/v1/tenants/${tenantId}/open-games/${gameId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, reason: reason?.trim() || undefined }),
  });
}

export async function checkInTenantParticipant(
  tenantId: string,
  gameId: string,
  participantId: string,
  checkedIn: boolean
): Promise<ApiResponse<OpenGameDetail>> {
  return apiFetch<OpenGameDetail>(
    `/api/v1/tenants/${tenantId}/open-games/${gameId}/participants/${participantId}/check-in`,
    {
      method: 'POST',
      body: JSON.stringify({ checkedIn }),
    }
  );
}

export async function postTenantOpenGameMessage(
  tenantId: string,
  gameId: string,
  message: string
): Promise<ApiResponse<OpenGameDetail>> {
  return apiFetch<OpenGameDetail>(`/api/v1/tenants/${tenantId}/open-games/${gameId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ message }),
  });
}
