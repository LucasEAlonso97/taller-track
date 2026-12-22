export function getLoginErrorMessage(
  status: number,
): string {
  if (status === 429) {
    return 'Demasiados intentos. Esperá un minuto y volvé a probar.';
  }

  if (status === 400 || status === 401) {
    return 'Email o contraseña incorrectos.';
  }

  return 'No se pudo iniciar sesión. Probá de nuevo en unos minutos.';
}
