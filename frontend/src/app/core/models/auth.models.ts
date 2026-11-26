export interface LoginRequest {
  username: string;
  password: string;
}

export interface ProfileResponse {
  codper: number;
  nombre: string;
  apellidoPaterno: string | null;
  apellidoMaterno: string | null;
  nombreCompleto: string;
  tipoPersonal: string | null;
  foto: string | null;
}

export interface RoleResponse {
  codr: number;
  nombre: string;
}

export interface ProcessResponse {
  codp: number;
  nombre: string;
  enlace: string;
}

export interface MenuResponse {
  codm: number;
  nombreMenu: string;
  procesos: ProcessResponse[];
}

export interface ActiveRoleResponse {
  rolActivo: RoleResponse;
  menus: MenuResponse[];
}

export interface LoginResponse {
  token: string;
  username: string;
  user: string;
  cedula: string | null;
  fecha: string;
}

export interface UserContextResponse {
  perfil: ProfileResponse;
  roles: RoleResponse[];
}

export interface AuthSession extends LoginResponse, UserContextResponse {
  rolActivo: RoleResponse | null;
  menus: MenuResponse[];
}
