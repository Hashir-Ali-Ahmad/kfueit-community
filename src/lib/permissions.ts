import { ROLES } from "./roles";

const rolePriority = {
  [ROLES.USER]: 1,
  [ROLES.ADMIN]: 2,
  [ROLES.SUPER_ADMIN]: 3,
  [ROLES.OWNER]: 4,
};

export function hasRequiredRole(
  userRole: string,
  requiredRole: string
): boolean {
  return rolePriority[userRole as keyof typeof rolePriority] >= rolePriority[requiredRole as keyof typeof rolePriority];
}
