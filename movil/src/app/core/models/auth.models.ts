/** Contrato de `POST /auth/login`. */
export interface LoginRequest {
  username: string;
  password: string;
}

/** Respuesta de `POST /auth/login`. */
export interface LoginResponse {
  token: string;
  username: string;
  user: string;
  cedula: string | null;
  fecha: string;
}

/** Perfil de la persona autenticada (`GET /auth/perfil`). */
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

/** Contexto de `GET /auth/perfil`. */
export interface UserContextResponse {
  perfil: ProfileResponse;
  roles: RoleResponse[];
}

/** Sesion persistida en el dispositivo. */
export interface AuthSession extends LoginResponse, UserContextResponse {}
