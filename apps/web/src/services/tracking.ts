import type {
  PublicTrackingData,
  QuoteResponseStatus,
} from '../types/tracking';

const API_URL =
  import.meta.env.VITE_API_URL ??
  'http://localhost:3000/api';

export async function getPublicTracking(
  token: string,
): Promise<PublicTrackingData> {
  const response = await fetch(
    `${API_URL}/tracking/${token}`,
  );

  if (!response.ok) {
    if (
      response.status === 404 ||
      response.status === 400
    ) {
      throw new Error(
        'No encontramos una reparación asociada a este enlace.',
      );
    }

    throw new Error(
      'No se pudo consultar el estado de la reparación.',
    );
  }

  return response.json() as Promise<PublicTrackingData>;
}

/**
 * Devuelve también los datos actualizados cuando el presupuesto
 * cambió o ya fue respondido, para mostrar el estado real.
 */
export async function respondQuote(
  token: string,
  status: QuoteResponseStatus,
  quoteUpdatedAt: string,
): Promise<{
  tracking: PublicTrackingData | null;
  error: string | null;
}> {
  try {
    const response = await fetch(
      `${API_URL}/tracking/${token}/quote-response`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status,
          quoteUpdatedAt,
        }),
      },
    );

    if (response.ok) {
      return {
        tracking:
          (await response.json()) as PublicTrackingData,
        error: null,
      };
    }

    if (response.status === 409) {
      return {
        tracking: await getPublicTracking(token),
        error:
          'El presupuesto cambió o ya fue respondido. Revisá los datos actualizados.',
      };
    }

    return {
      tracking: null,
      error:
        response.status === 429
          ? 'Demasiados intentos. Esperá un minuto y volvé a probar.'
          : 'No se pudo enviar tu respuesta. Probá de nuevo o comunicate con el taller.',
    };
  } catch {
    return {
      tracking: null,
      error:
        'No se pudo enviar tu respuesta. Revisá tu conexión y probá de nuevo.',
    };
  }
}
