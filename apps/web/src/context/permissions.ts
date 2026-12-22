import {
  createContext,
  useContext,
} from 'react';

/**
 * Los usuarios de solo lectura ven todo sin controles de edición.
 * El bloqueo real está en la API.
 */
export const CanEditContext = createContext(true);

export function useCanEdit(): boolean {
  return useContext(CanEditContext);
}
