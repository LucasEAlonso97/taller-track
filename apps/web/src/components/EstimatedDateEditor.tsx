import {
  type FormEvent,
  useState,
} from 'react';

import { useCanEdit } from '../context/permissions';
import { updateEstimatedDate } from '../services/repair-orders';

import type { RepairOrder } from '../types/repair-order';
import { toDateTimeInputValue } from '../utils/date-time-input';

interface EstimatedDateEditorProps {
  order: RepairOrder;
  onOrderUpdated: (
    order: RepairOrder,
  ) => void;
}

export function EstimatedDateEditor({
  order,
  onOrderUpdated,
}: EstimatedDateEditorProps) {
  const [draft, setDraft] =
    useState<string | null>(null);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const canEdit = useCanEdit();

  const isClosed = [
    'DELIVERED',
    'CANCELLED',
    'UNREPAIRED',
  ].includes(order.status);

  const isLocked = isClosed || !canEdit;

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    event.preventDefault();

    try {
      setSaving(true);
      setError(null);

      const updatedOrder =
        await updateEstimatedDate(
          order.id,
          draft
            ? new Date(draft).toISOString()
            : null,
        );

      setDraft(null);
      onOrderUpdated(updatedOrder);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'No se pudo guardar la fecha estimada.',
      );
    } finally {
      setSaving(false);
    }
  };

  if (draft !== null) {
    return (
      <form
        className="estimated-date-form"
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
      >
        <label>
          Entrega estimada

          <input
            type="datetime-local"
            value={draft}
            onChange={(event) =>
              setDraft(event.target.value)
            }
            disabled={saving}
          />
        </label>

        <div className="estimated-date-actions">
          <button
            type="button"
            className="secondary-button"
            disabled={saving}
            onClick={() => {
              setDraft(null);
              setError(null);
            }}
          >
            Cancelar
          </button>

          <button
            type="submit"
            className="primary-button"
            disabled={saving}
          >
            {saving
              ? 'Guardando...'
              : 'Guardar fecha'}
          </button>
        </div>

        <p className="estimated-date-hint">
          Dejala vacía para quitar la fecha. El
          cliente la ve en su seguimiento.
        </p>

        {error && (
          <p className="internal-note-error">
            {error}
          </p>
        )}
      </form>
    );
  }

  if (
    isLocked &&
    !order.estimatedCompletionDate
  ) {
    return null;
  }

  return (
    <div className="repair-estimated">
      <span>
        Entrega estimada:{' '}
        {order.estimatedCompletionDate
          ? new Date(
              order.estimatedCompletionDate,
            ).toLocaleString('es-AR', {
              dateStyle: 'short',
              timeStyle: 'short',
            })
          : 'sin fecha'}
      </span>

      {!isLocked && (
        <button
          type="button"
          className="diagnosis-edit-button"
          onClick={() =>
            setDraft(
              toDateTimeInputValue(
                order.estimatedCompletionDate,
              ),
            )
          }
        >
          {order.estimatedCompletionDate
            ? 'Cambiar fecha'
            : 'Agregar fecha'}
        </button>
      )}
    </div>
  );
}
