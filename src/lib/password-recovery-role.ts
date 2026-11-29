export type PasswordRecoveryRole = "usuario" | "proveedor";

export function getPasswordRecoveryRole(
  value: string | null | undefined,
): PasswordRecoveryRole {
  return value === "proveedor" ? "proveedor" : "usuario";
}

export function getPasswordRecoveryLoginPath(
  role: PasswordRecoveryRole,
): string {
  return role === "proveedor" ? "/login_proveedor" : "/login_usuario";
}
