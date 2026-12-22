import { IsIn } from 'class-validator';

export const ASSIGNABLE_ROLES = ['TECHNICIAN', 'VIEWER'] as const;

export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

export class UpdateUserRoleDto {
  @IsIn(ASSIGNABLE_ROLES, { message: 'El rol no es válido.' })
  role!: AssignableRole;
}
