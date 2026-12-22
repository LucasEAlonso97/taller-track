import { useState } from 'react';

import { respondQuote } from '../services/tracking';

import type {
  PublicTrackingData,
  PublicTrackingQuote,
  QuoteResponseStatus,
} from '../types/tracking';

interface QuoteResponseProps {
  token: string;
  quote: PublicTrackingQuote;
  formattedAmount: string;
  onUpdated: (
    tracking: PublicTrackingData,
  ) => void;
  onError: (message: string | null) => void;
}

export function QuoteResponse({
  token,
  quote,
  formattedAmount,
  onUpdated,
  onError,
}: QuoteResponseProps) {
  const [choice, setChoice] =
    useState<QuoteResponseStatus | null>(null);

  const [sending, setSending] =
    useState(false);

  const handleConfirm =
    async (): Promise<void> => {
      if (!choice) {
        return;
      }

      setSending(true);
      onError(null);

      const { tracking, error } =
        await respondQuote(
          token,
          choice,
          quote.updatedAt,
        );

      setSending(false);
      setChoice(null);
      onError(error);

      if (tracking) {
        onUpdated(tracking);
      }
    };

  if (!choice) {
    return (
      <div className="public-quote-response">
        <button
          type="button"
          className="quote-approve-button"
          onClick={() => {
            setChoice('APPROVED');
            onError(null);
          }}
        >
          Aprobar presupuesto
        </button>

        <button
          type="button"
          className="quote-reject-button"
          onClick={() => {
            setChoice('REJECTED');
            onError(null);
          }}
        >
          Rechazar
        </button>
      </div>
    );
  }

  return (
    <div className="public-quote-confirm">
      <p>
        {choice === 'APPROVED'
          ? `¿Aprobás el presupuesto de ${formattedAmount}? El taller va a empezar la reparación.`
          : '¿Rechazás el presupuesto? El equipo queda sin reparar.'}
      </p>

      <div className="public-quote-response">
        <button
          type="button"
          className={
            choice === 'APPROVED'
              ? 'quote-approve-button'
              : 'danger-button'
          }
          disabled={sending}
          onClick={() => {
            void handleConfirm();
          }}
        >
          {sending
            ? 'Enviando...'
            : choice === 'APPROVED'
              ? 'Sí, aprobar'
              : 'Sí, rechazar'}
        </button>

        <button
          type="button"
          className="quote-reject-button"
          disabled={sending}
          onClick={() => setChoice(null)}
        >
          Volver
        </button>
      </div>
    </div>
  );
}
