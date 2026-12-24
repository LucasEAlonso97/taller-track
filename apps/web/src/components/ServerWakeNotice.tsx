import { useEffect, useState } from 'react';

const SLOW_AFTER_MS = 3000;

/**
 * El hosting gratuito apaga la API cuando nadie la usa. Sin este
 * aviso, la primera carga parece un error.
 */
export function ServerWakeNotice() {
  const [waking, setWaking] =
    useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const timeout = window.setTimeout(
      () => setWaking(true),
      SLOW_AFTER_MS,
    );

    const checkServer =
      async (): Promise<void> => {
        try {
          await fetch(
            `${import.meta.env.VITE_API_URL}/health`,
            { signal: controller.signal },
          );
        } catch {
          // Cada pantalla ya muestra su propio error.
        } finally {
          window.clearTimeout(timeout);

          if (!controller.signal.aborted) {
            setWaking(false);
          }
        }
      };

    void checkServer();

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  return (
    <div
      className="server-wake"
      role="status"
    >
      {waking && (
        <div className="server-wake-notice">
          <span
            className="server-wake-spinner"
            aria-hidden="true"
          />

          <span>
            <strong>
              Despertando el servidor...
            </strong>{' '}
            La primera carga puede tardar hasta
            un minuto.
          </span>
        </div>
      )}
    </div>
  );
}
