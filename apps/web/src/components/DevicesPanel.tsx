import {
  type ChangeEvent,
  type FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { useCanEdit } from '../context/permissions';

import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { SearchInput } from './SearchInput';

import {
  createDevice,
  deleteDevice,
  getDevices,
  updateDevice,
} from '../services/devices';

import { getClients } from '../services/clients';

import type { Client } from '../types/client';

import type {
  CreateDeviceInput,
  Device,
} from '../types/device';

const initialForm: CreateDeviceInput = {
  type: '',
  brand: '',
  model: '',
  serialNumber: '',
  accessories: '',
  initialCondition: '',
  clientId: '',
};

interface DevicesPanelProps {
  canDelete?: boolean;
}

export function DevicesPanel({
  canDelete = false,
}: DevicesPanelProps) {
  const canEdit = useCanEdit();

  const [devices, setDevices] =
    useState<Device[]>([]);

  const [clients, setClients] =
    useState<Client[]>([]);

  const [form, setForm] =
    useState<CreateDeviceInput>(
      initialForm,
    );

  const [
    editingDevice,
    setEditingDevice,
  ] = useState<Device | null>(null);

  const formRef = useRef<HTMLElement>(null);

  const [search, setSearch] =
    useState('');

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [
    deviceToDelete,
    setDeviceToDelete,
  ] = useState<Device | null>(null);

  const [
    deletingDeviceId,
    setDeletingDeviceId,
  ] = useState<string | null>(null);

  const filteredDevices =
    useMemo(() => {
      const query = search
        .trim()
        .toLowerCase();

      if (!query) {
        return devices;
      }

      return devices.filter(
        (device) => {
          const owner =
            `${device.client.firstName} ${device.client.lastName}`.toLowerCase();

          const serialMatches =
            device.serialNumber
              ?.toLowerCase()
              .includes(query) ??
            false;

          return (
            owner.includes(query) ||
            device.type
              .toLowerCase()
              .includes(query) ||
            device.brand
              .toLowerCase()
              .includes(query) ||
            device.model
              .toLowerCase()
              .includes(query) ||
            serialMatches
          );
        },
      );
    }, [devices, search]);

  useEffect(() => {
    const loadData =
      async (): Promise<void> => {
        try {
          setError(null);

          const [
            devicesData,
            clientsData,
          ] = await Promise.all([
            getDevices(),
            getClients(),
          ]);

          setDevices(devicesData);
          setClients(clientsData);
        } catch (error) {
          setError(
            error instanceof Error
              ? error.message
              : 'No se pudieron cargar los equipos.',
          );
        } finally {
          setLoading(false);
        }
      };

    void loadData();
  }, []);

  const handleChange = (
    event: ChangeEvent<
      | HTMLInputElement
      | HTMLTextAreaElement
      | HTMLSelectElement
    >,
  ): void => {
    const { name, value } =
      event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleEditDevice = (
    device: Device,
  ): void => {
    setEditingDevice(device);
    setError(null);

    setForm({
      type: device.type,
      brand: device.brand,
      model: device.model,
      serialNumber:
        device.serialNumber ?? '',
      accessories:
        device.accessories ?? '',
      initialCondition:
        device.initialCondition ?? '',
      clientId: device.clientId,
    });

    formRef.current?.scrollIntoView({
      block: 'start',
    });
  };

  const handleCancelEdit = (): void => {
    setEditingDevice(null);
    setForm(initialForm);
    setError(null);
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    event.preventDefault();

    try {
      setSaving(true);
      setError(null);

      if (editingDevice) {
        const updatedDevice =
          await updateDevice(
            editingDevice.id,
            {
              type: form.type,
              brand: form.brand,
              model: form.model,
              serialNumber:
                form.serialNumber || null,
              accessories:
                form.accessories || null,
              initialCondition:
                form.initialCondition ||
                null,
            },
          );

        setDevices((current) =>
          current.map((device) =>
            device.id === updatedDevice.id
              ? updatedDevice
              : device,
          ),
        );

        setEditingDevice(null);
        setForm(initialForm);

        return;
      }

      const newDevice =
        await createDevice({
          type: form.type,
          brand: form.brand,
          model: form.model,
          clientId: form.clientId,

          serialNumber:
            form.serialNumber ||
            undefined,

          accessories:
            form.accessories ||
            undefined,

          initialCondition:
            form.initialCondition ||
            undefined,
        });

      setDevices((current) => [
        newDevice,
        ...current,
      ]);

      setForm(initialForm);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'No se pudo guardar el equipo.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDevice =
    async (): Promise<void> => {
      if (!deviceToDelete) {
        return;
      }

      const deviceId =
        deviceToDelete.id;

      try {
        setDeletingDeviceId(
          deviceId,
        );

        setError(null);

        await deleteDevice(deviceId);

        setDevices((current) =>
          current.filter(
            (device) =>
              device.id !==
              deviceId,
          ),
        );

        if (
          editingDevice?.id === deviceId
        ) {
          handleCancelEdit();
        }

        setDeviceToDelete(null);
      } catch (error) {
        setDeviceToDelete(null);

        setError(
          error instanceof Error
            ? error.message
            : 'No se pudo eliminar el equipo.',
        );
      } finally {
        setDeletingDeviceId(null);
      }
    };

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">
            Equipos
          </p>

          <h2>
            Gestión de equipos
          </h2>

          <p>
            Registrá los dispositivos
            que ingresan al taller y
            asocialos con sus
            propietarios.
          </p>
        </div>

        <div className="client-counter">
          <strong>
            {devices.length}
          </strong>

          <span>
            equipos
          </span>
        </div>
      </header>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      <div className="dashboard-grid">
        {canEdit && (
          <section
          ref={formRef}
          className="panel"
        >
          <div className="panel-header">
            <div>
              <span className="panel-label">
                {editingDevice
                  ? 'Edición'
                  : 'Nuevo registro'}
              </span>

              <h3>
                {editingDevice
                  ? 'Editar equipo'
                  : 'Agregar equipo'}
              </h3>
            </div>
          </div>

          {clients.length === 0 &&
          !loading ? (
            <p className="empty-state">
              Primero necesitás
              registrar al menos un
              cliente.
            </p>
          ) : (
            <form
              className="client-form"
              onSubmit={handleSubmit}
            >
              <label>
                Propietario

                <select
                  name="clientId"
                  value={form.clientId}
                  onChange={
                    handleChange
                  }
                  required
                  disabled={
                    editingDevice !== null
                  }
                >
                  <option value="">
                    Seleccionar cliente
                  </option>

                  {clients.map(
                    (client) => (
                      <option
                        key={
                          client.id
                        }
                        value={
                          client.id
                        }
                      >
                        {
                          client.firstName
                        }{' '}
                        {
                          client.lastName
                        }
                        {' — '}
                        {
                          client.phone
                        }
                      </option>
                    ),
                  )}
                </select>
              </label>

              <div className="form-row">
                <label>
                  Tipo

                  <input
                    type="text"
                    name="type"
                    value={
                      form.type
                    }
                    onChange={
                      handleChange
                    }
                    required
                    minLength={2}
                    placeholder="Notebook"
                  />
                </label>

                <label>
                  Marca

                  <input
                    type="text"
                    name="brand"
                    value={
                      form.brand
                    }
                    onChange={
                      handleChange
                    }
                    required
                    minLength={2}
                    placeholder="Lenovo"
                  />
                </label>
              </div>

              <label>
                Modelo

                <input
                  type="text"
                  name="model"
                  value={
                    form.model
                  }
                  onChange={
                    handleChange
                  }
                  required
                  placeholder="ThinkPad T480"
                />
              </label>

              <label>
                Número de serie

                <input
                  type="text"
                  name="serialNumber"
                  value={
                    form.serialNumber ??
                    ''
                  }
                  onChange={
                    handleChange
                  }
                  placeholder="Opcional"
                />
              </label>

              <label>
                Accesorios recibidos

                <textarea
                  name="accessories"
                  value={
                    form.accessories ??
                    ''
                  }
                  onChange={
                    handleChange
                  }
                  rows={3}
                  placeholder="Ej: cargador original, funda..."
                />
              </label>

              <label>
                Estado inicial

                <textarea
                  name="initialCondition"
                  value={
                    form.initialCondition ??
                    ''
                  }
                  onChange={
                    handleChange
                  }
                  rows={4}
                  placeholder="Ej: marcas de uso, pantalla rota..."
                />
              </label>

              <button
                className="primary-button"
                type="submit"
                disabled={saving}
              >
                {saving
                  ? 'Guardando...'
                  : editingDevice
                    ? 'Guardar cambios'
                    : 'Registrar equipo'}
              </button>

              {editingDevice && (
                <button
                  className="secondary-button"
                  type="button"
                  disabled={saving}
                  onClick={handleCancelEdit}
                >
                  Cancelar
                </button>
              )}
            </form>
          )}
        </section>
        )}

        <section className="panel">
          <div className="panel-header">
            <div>
              <span className="panel-label">
                Inventario
              </span>

              <h3>
                Equipos registrados
              </h3>
            </div>
          </div>

          {!loading &&
            devices.length > 0 && (
              <SearchInput
                value={search}
                onChange={
                  setSearch
                }
                placeholder="Buscar por propietario, marca, modelo o serie..."
              />
            )}

          {loading && (
            <p className="empty-state">
              Cargando equipos...
            </p>
          )}

          {!loading &&
            devices.length ===
              0 && (
              <p className="empty-state">
                Todavía no hay
                equipos registrados.
              </p>
            )}

          {!loading &&
            devices.length > 0 &&
            filteredDevices.length ===
              0 && (
              <p className="empty-state">
                No encontramos equipos
                para "{search}".
              </p>
            )}

          {!loading &&
            filteredDevices.length >
              0 && (
              <div className="device-list">
                {filteredDevices.map(
                  (device) => (
                    <article
                      className="device-card"
                      key={device.id}
                    >
                      <div className="device-card-top">
                        <div>
                          <span className="device-type">
                            {
                              device.type
                            }
                          </span>

                          <h4>
                            {
                              device.brand
                            }{' '}
                            {
                              device.model
                            }
                          </h4>
                        </div>

                        {device.serialNumber && (
                          <span className="device-serial">
                            SN:{' '}
                            {
                              device.serialNumber
                            }
                          </span>
                        )}
                      </div>

                      <p className="device-owner">
                        {
                          device.client
                            .firstName
                        }{' '}
                        {
                          device.client
                            .lastName
                        }
                      </p>

                      <span className="device-phone">
                        {
                          device.client
                            .phone
                        }
                      </span>

                      {device.accessories && (
                        <div className="device-detail">
                          <strong>
                            Accesorios
                          </strong>

                          <p>
                            {
                              device.accessories
                            }
                          </p>
                        </div>
                      )}

                      {device.initialCondition && (
                        <div className="device-detail">
                          <strong>
                            Estado al
                            ingresar
                          </strong>

                          <p>
                            {
                              device.initialCondition
                            }
                          </p>
                        </div>
                      )}

                      {canEdit && (
                        <button
                        type="button"
                        className="secondary-button device-edit-button"
                        onClick={() =>
                          handleEditDevice(
                            device,
                          )
                        }
                      >
                        Editar
                      </button>
                      )}

                      {canDelete && (
                        <div className="repair-danger-zone">
                          <div>
                            <strong>
                              Eliminar
                              equipo
                            </strong>

                            <span>
                              Solo puede
                              eliminarse si
                              no tiene
                              reparaciones
                              asociadas.
                            </span>
                          </div>

                          <button
                            type="button"
                            className="danger-button"
                            onClick={() =>
                              setDeviceToDelete(
                                device,
                              )
                            }
                          >
                            Eliminar
                          </button>
                        </div>
                      )}
                    </article>
                  ),
                )}
              </div>
            )}
        </section>
      </div>

      {deviceToDelete && (
        <ConfirmDeleteModal
          title="Eliminar equipo"
          description={`${deviceToDelete.brand} ${deviceToDelete.model} · ${deviceToDelete.client.firstName} ${deviceToDelete.client.lastName}`}
          confirmLabel="Eliminar equipo"
          loading={
            deletingDeviceId ===
            deviceToDelete.id
          }
          onCancel={() =>
            setDeviceToDelete(null)
          }
          onConfirm={() =>
            void handleDeleteDevice()
          }
        />
      )}
    </>
  );
}