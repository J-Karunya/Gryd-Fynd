import type { RoleType, TenantMembership, UserSummary } from '@/types/auth';

export type PortalMode = 'PLAYER' | 'OWNER' | 'STAFF' | 'FINANCE' | 'ADMIN';

const ACTIVE_PORTAL_KEY = 'grydfynd_active_portal';

export function getUserRoles(user: UserSummary | null): RoleType[] {
  if (!user) return [];
  const globalRoles = user.globalRoles || [];
  const tenantRoles = (user.memberships || []).map((m: TenantMembership) => m.role);
  return Array.from(new Set([...globalRoles, ...tenantRoles]));
}

export function hasOwnerAccess(user: UserSummary | null): boolean {
  const roles = getUserRoles(user);
  return roles.includes('VENUE_OWNER') || roles.includes('VENUE_MANAGER');
}

export function hasStrictOwnerAccess(user: UserSummary | null): boolean {
  const roles = getUserRoles(user);
  return roles.includes('VENUE_OWNER');
}

export function hasStaffAccess(user: UserSummary | null): boolean {
  const roles = getUserRoles(user);
  return roles.includes('GROUND_STAFF');
}

export function hasFinanceAccess(user: UserSummary | null): boolean {
  const roles = getUserRoles(user);
  return roles.includes('FINANCE_MANAGER');
}

export function hasAdminAccess(user: UserSummary | null): boolean {
  const roles = getUserRoles(user);
  return roles.includes('PLATFORM_ADMIN');
}

export function hasPlayerAccess(user: UserSummary | null): boolean {
  const roles = getUserRoles(user);
  return roles.includes('CUSTOMER');
}

export function isPortalValidForUser(user: UserSummary | null, portal: PortalMode): boolean {
  if (!user) return false;
  switch (portal) {
    case 'ADMIN':
      return hasAdminAccess(user);
    case 'OWNER':
      return hasOwnerAccess(user);
    case 'STAFF':
      return hasStaffAccess(user) || hasOwnerAccess(user);
    case 'FINANCE':
      return hasFinanceAccess(user) || hasStrictOwnerAccess(user) || hasAdminAccess(user);
    case 'PLAYER':
      return hasPlayerAccess(user);
    default:
      return false;
  }
}

export function setActivePortal(portal: PortalMode | null): void {
  if (typeof window === 'undefined') return;
  if (!portal) {
    sessionStorage.removeItem(ACTIVE_PORTAL_KEY);
  } else {
    sessionStorage.setItem(ACTIVE_PORTAL_KEY, portal);
  }
}

export function getStoredActivePortal(): PortalMode | null {
  if (typeof window === 'undefined') return null;
  const raw = sessionStorage.getItem(ACTIVE_PORTAL_KEY);
  if (raw === 'PLAYER' || raw === 'OWNER' || raw === 'STAFF' || raw === 'FINANCE' || raw === 'ADMIN') {
    return raw;
  }
  return null;
}

export function resolveUserPortal(user: UserSummary | null): PortalMode {
  if (!user) return 'PLAYER';
  const stored = getStoredActivePortal();
  if (stored && isPortalValidForUser(user, stored)) {
    return stored;
  }
  if (hasAdminAccess(user)) return 'ADMIN';
  if (hasOwnerAccess(user)) return 'OWNER';
  if (hasStaffAccess(user)) return 'STAFF';
  if (hasFinanceAccess(user)) return 'FINANCE';
  return 'PLAYER';
}

export function getDefaultHomeRoute(user: UserSummary | null, portalOverride?: PortalMode): string {
  if (!user) return '/';
  const portal = portalOverride || resolveUserPortal(user);
  switch (portal) {
    case 'ADMIN':
      return '/admin/dashboard';
    case 'OWNER':
      return (user.memberships || []).length > 0 ? '/owner/dashboard' : '/owner/onboarding';
    case 'STAFF':
      return '/staff/dashboard';
    case 'FINANCE':
      return '/owner/finance/summary';
    case 'PLAYER':
    default:
      return '/';
  }
}

export function getPortalLabel(portal: PortalMode): string {
  switch (portal) {
    case 'OWNER':
      return 'Turf Owner';
    case 'STAFF':
      return 'Venue Staff';
    case 'FINANCE':
      return 'Finance';
    case 'ADMIN':
      return 'Platform Admin';
    case 'PLAYER':
    default:
      return 'Player';
  }
}

export function canAccessRoles(user: UserSummary | null, allowedRoles?: RoleType[]): boolean {
  if (!allowedRoles || allowedRoles.length === 0) return true;
  const roles = getUserRoles(user);
  return allowedRoles.some((r) => roles.includes(r));
}
