import {
  useEffect,
  useState,
} from 'react';

import { getRepairSummary } from '../services/repair-orders';

import type { RepairFilter } from '../types/repair-filter';

import type {
  RepairStatus,
  RepairSummary,
} from '../types/repair-order';

const statusLabels: Record<RepairStatus, string> = {
  RECEIVED: 'Recibido',
  IN_DIAGNOSIS: 'En diagnóstico',
  WAITING_APPROVAL: 'Esperando aprobación',
  IN_REPAIR: 'En reparación',
  READY_FOR_PICKUP: 'Listo para retirar',
  DELIVERED: 'Entregado',
  CANCELLED: 'Cancelado',
  UNREPAIRED: 'Sin reparación',
};

interface DashboardPanelProps {
  onOpenRepairs: (filter: RepairFilter) => void;
}

export function DashboardPanel({
  onOpenRepairs,
}: DashboardPanelProps) {
  const [summary, setSummary] =
    useState<RepairSummary | null>(null);

  const [error, setError] =
    useState<string | null>(null);

  useEffect(() => {
    const loadDashboard =
      async (): Promise<void> => {
        try {
          setSummary(
            await getRepairSummary(),
          );
        } catch (error) {
          setError(
            error instanceof Error
              ? error.message
              : 'No se pudo cargar el dashboard.',
          );
        }
      };

    void loadDashboard();
  }, []);

  if (error) {
    return (
      <div className="panel">
        <p className="error-message">
          {error}
        </p>
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="panel">
        <p>Cargando dashboard...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-panel">
      <div className="section-heading">
        <div>
          <h1>Inicio</h1>

          <p>
            Resumen general del taller.
          </p>
        </div>
      </div>

      <div className="dashboard-stats">
        <article className="dashboard-stat-card">
          <span>Clientes</span>

          <strong>
            {summary.clients}
          </strong>
        </article>

        <article className="dashboard-stat-card">
          <span>Equipos</span>

          <strong>
            {summary.devices}
          </strong>
        </article>

        <article className="dashboard-stat-card">
          <span>
            Reparaciones activas
          </span>

          <strong>
            {
              summary.active
            }
          </strong>
        </article>

        <article className="dashboard-stat-card">
          <span>
            Total de órdenes
          </span>

          <strong>
            {summary.total}
          </strong>
        </article>
      </div>

      <section className="dashboard-attention-section">
        <div className="dashboard-section-header">
          <div>
            <span className="dashboard-eyebrow">
              Trabajo pendiente
            </span>

            <h2>
              Necesitan atención
            </h2>
          </div>

          <p>
            Situaciones que conviene
            revisar hoy.
          </p>
        </div>

        <div className="dashboard-attention-grid">
          <button
            type="button"
            className="attention-card"
            onClick={() =>
              onOpenRepairs(
                'CLIENT_RESPONSE',
              )
            }
          >
            <div>
              <span className="attention-card-label">
                Respuestas de clientes
              </span>

              <strong>
                {summary.clientResponses}
              </strong>
            </div>

            <span className="attention-card-description">
              Presupuestos respondidos desde el
              enlace en los últimos 3 días
            </span>
          </button>

          <button
            type="button"
            className="attention-card"
            onClick={() =>
              onOpenRepairs(
                'WAITING_APPROVAL',
              )
            }
          >
            <div>
              <span className="attention-card-label">
                Esperando aprobación
              </span>

              <strong>
                {
                  summary.waitingApproval
                }
              </strong>
            </div>

            <span className="attention-card-description">
              Presupuestos pendientes de
              respuesta
            </span>
          </button>

          <button
            type="button"
            className="attention-card"
            onClick={() =>
              onOpenRepairs(
                'READY_FOR_PICKUP',
              )
            }
          >
            <div>
              <span className="attention-card-label">
                Listas para retirar
              </span>

              <strong>
                {
                  summary.readyForPickup
                }
              </strong>
            </div>

            <span className="attention-card-description">
              Equipos esperando al cliente
            </span>
          </button>

          <button
            type="button"
            className={`attention-card ${
              summary.overdue > 0
                ? 'attention-card-warning'
                : ''
            }`}
            onClick={() =>
              onOpenRepairs('OVERDUE')
            }
          >
            <div>
              <span className="attention-card-label">
                Reparaciones atrasadas
              </span>

              <strong>
                {
                  summary.overdue
                }
              </strong>
            </div>

            <span className="attention-card-description">
              Superaron la fecha estimada
            </span>
          </button>

          <button
            type="button"
            className={`attention-card ${
              summary.stale > 0
                ? 'attention-card-warning'
                : ''
            }`}
            onClick={() =>
              onOpenRepairs('STALE')
            }
          >
            <div>
              <span className="attention-card-label">
                Sin actualizar +3 días
              </span>

              <strong>
                {
                  summary.stale
                }
              </strong>
            </div>

            <span className="attention-card-description">
              Órdenes activas sin movimientos
              recientes
            </span>
          </button>
        </div>
      </section>

      <section className="dashboard-recent-section">
        <div className="dashboard-section-header">
          <div>
            <span className="dashboard-eyebrow">
              Actividad
            </span>

            <h2>
              Reparaciones recientes
            </h2>
          </div>
        </div>

        {summary.recentOrders
          .length === 0 ? (
          <p className="empty-state">
            Todavía no hay reparaciones.
          </p>
        ) : (
          <div className="recent-orders">
            {summary.recentOrders.map(
              (order) => (
                <article
                  className="recent-order"
                  key={order.id}
                >
                  <div>
                    <strong>
                      {order.code}
                    </strong>

                    <span>
                      {order.device.brand}{' '}
                      {order.device.model}
                    </span>
                  </div>

                  <span
                    className={`repair-status status-${order.status.toLowerCase()}`}
                  >
                    {
                      statusLabels[
                        order.status
                      ]
                    }
                  </span>
                </article>
              ),
            )}
          </div>
        )}
      </section>
    </div>
  );
}