export type UserRole =
  | 'ADMIN'
  | 'TECHNICIAN'
  | 'VIEWER';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AssignableRole = Exclude<
  UserRole,
  'ADMIN'
>;

export interface CreateTechnicianInput {
  name: string;
  email: string;
  password: string;
  role: AssignableRole;
}

export interface ResetTechnicianPasswordInput {
  newPassword: string;
}

export interface ResetTechnicianPasswordResponse {
  message: string;
}