import { ROLES } from "./roles";

const rolePriority = {
  [ROLES.USER]: 1,
  [ROLES.MODERATOR]: 2,
  [ROLES.ADMIN]: 3,
  [ROLES.SUPER_ADMIN]: 4,
  [ROLES.OWNER]: 5,
};

export function hasRequiredRole(
  userRole: string,
  requiredRole: string
): boolean {
  return rolePriority[userRole as keyof typeof rolePriority] >= rolePriority[requiredRole as keyof typeof rolePriority];
}
