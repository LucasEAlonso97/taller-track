import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from './../src/app.module';
import { configureApp } from './../src/configure-app';
import { PrismaService } from './../src/database/prisma.service';
import { seedDemoData } from './../src/demo/demo-seeder';
import { UsersService } from './../src/users/users.service';

interface CreatedOrder {
  id: string;
  code: string;
  status: string;
  trackingToken: string;
  deviceId: string;
  estimatedCompletionDate: string | null;
  statusHistory: { changedBy: { name: string } | null }[];
  deliveredAt: string | null;
}

describe('TallerTrack (e2e)', () => {
  let app: NestExpressApplication;
  let token: string;

  const admin = {
    email: 'admin@taller.test',
    password: 'clave-segura-1',
  };

  const http = () => request(app.getHttpServer());

  const send = (method: 'post' | 'patch', path: string, body: object) =>
    http()
      [method](`/api${path}`)
      .set('Authorization', `Bearer ${token}`)
      .send(body);

  const createOrder = async (reportedIssue: string) => {
    const client = await send('post', '/clients', {
      firstName: 'Ana',
      lastName: 'Paz',
      phone: '11 2345-6789',
    }).expect(201);

    const device = await send('post', '/devices', {
      type: 'Notebook',
      brand: 'Lenovo',
      model: 'ThinkPad',
      clientId: (client.body as { id: string }).id,
    }).expect(201);

    const order = await send('post', '/repair-orders', {
      deviceId: (device.body as { id: string }).id,
      reportedIssue,
    }).expect(201);

    return order.body as CreatedOrder;
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = module.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();

    await app.get(PrismaService).$executeRaw`TRUNCATE "Client", "User" CASCADE`;

    const setup = { name: 'Admin', ...admin };

    await http()
      .post('/api/auth/setup')
      .send({ ...setup, setupKey: 'incorrecta' })
      .expect(403);

    await http()
      .post('/api/auth/setup')
      .send({ ...setup, setupKey: 'e2e-setup-key' })
      .expect(201);

    await http()
      .post('/api/auth/setup')
      .send({ ...setup, setupKey: 'e2e-setup-key' })
      .expect(409);

    const login = await http().post('/api/auth/login').send(admin).expect(201);

    token = (login.body as { accessToken: string }).accessToken;
  });

  afterAll(async () => {
    await app?.close();
  });

  it('responde el estado de la API sin autenticación', () =>
    http().get('/api/health').expect(200));

  it('pide autenticación para los datos del taller', async () => {
    await http().get('/api/clients').expect(401);
    await http().get('/api/repair-orders').expect(401);
  });

  it('recorre una reparación desde el ingreso hasta la entrega', async () => {
    const order = await createOrder('No enciende');

    expect(order.status).toBe('RECEIVED');

    const quoted = await send('patch', `/repair-orders/${order.id}/quote`, {
      amount: 45000,
    }).expect(200);
    expect(quoted.body).toMatchObject({ status: 'WAITING_APPROVAL' });

    const approved = await send(
      'patch',
      `/repair-orders/${order.id}/quote/status`,
      { status: 'APPROVED' },
    ).expect(200);
    expect(approved.body).toMatchObject({ status: 'IN_REPAIR' });

    const delivered = await send('patch', `/repair-orders/${order.id}/status`, {
      status: 'DELIVERED',
    }).expect(200);
    expect((delivered.body as CreatedOrder).deliveredAt).not.toBeNull();

    await send('patch', `/repair-orders/${order.id}/quote`, {
      amount: 50000,
    }).expect(400);
  });

  it('muestra el seguimiento público sin datos del cliente', async () => {
    const order = await createOrder('Pantalla rota');

    const response = await http()
      .get(`/api/tracking/${order.trackingToken}`)
      .expect(200);

    expect(response.body).toMatchObject({
      code: order.code,
      status: 'RECEIVED',
    });
    expect(JSON.stringify(response.body)).not.toMatch(/Ana|Paz|2345/);
  });

  it('cambia y quita la fecha estimada, y el cliente la ve', async () => {
    const order = await createOrder('Espera un repuesto');
    const date = '2030-01-15T15:00:00.000Z';

    const setDate = (estimatedCompletionDate: unknown) =>
      send('patch', `/repair-orders/${order.id}/estimated-date`, {
        estimatedCompletionDate,
      });

    const trackedDate = async () => {
      const response = await http().get(`/api/tracking/${order.trackingToken}`);

      return (response.body as CreatedOrder).estimatedCompletionDate;
    };

    await setDate(date).expect(200);
    expect(await trackedDate()).toBe(date);

    await setDate('2030-02-31').expect(400);
    await setDate(undefined).expect(400);
    expect(await trackedDate()).toBe(date);

    await setDate(null).expect(200);
    expect(await trackedDate()).toBeNull();
  });

  it('edita un equipo aunque tenga órdenes', async () => {
    const order = await createOrder('Teclado roto');

    const edit = (body: object) =>
      send('patch', `/devices/${order.deviceId}`, body);

    const response = await edit({
      brand: 'Dell',
      serialNumber: 'SN-1',
    }).expect(200);

    expect(response.body).toMatchObject({
      type: 'Notebook',
      brand: 'Dell',
      serialNumber: 'SN-1',
      client: { firstName: 'Ana' },
    });

    const cleared = await edit({ serialNumber: null }).expect(200);
    expect(cleared.body).toMatchObject({ brand: 'Dell', serialNumber: null });

    await edit({ brand: null }).expect(400);
    await edit({ clientId: order.deviceId }).expect(400);
    await send('patch', `/devices/${order.id}`, { brand: 'HP' }).expect(404);
  });

  it('registra quién recibió el equipo', async () => {
    const order = await createOrder('No carga');

    expect(order.statusHistory).toHaveLength(1);
    expect(order.statusHistory[0].changedBy?.name).toBe('Admin');
  });

  it('rechaza textos en blanco y quita espacios sobrantes', async () => {
    const client = { firstName: 'Eva', lastName: 'Luna', phone: '1123456789' };

    const messages = async (body: object) =>
      (
        (await send('post', '/clients', body).expect(400)).body as {
          message: string[];
        }
      ).message;

    expect(await messages({ ...client, firstName: '   ' })).toEqual([
      'El nombre es obligatorio.',
    ]);
    expect(await messages({ lastName: ' L ', phone: '      ' })).toEqual([
      'El nombre es obligatorio.',
      'El apellido debe tener al menos 2 caracteres.',
      'El teléfono es obligatorio.',
    ]);

    const created = await send('post', '/clients', {
      ...client,
      firstName: '  Eva ',
      email: ' eva@ejemplo.com ',
      notes: '   ',
    }).expect(201);

    expect(created.body).toMatchObject({
      firstName: 'Eva',
      email: 'eva@ejemplo.com',
      notes: null,
    });

    const order = await createOrder('Sin sonido');

    await send('patch', `/devices/${order.deviceId}`, { brand: '  ' }).expect(
      400,
    );
    await send('post', `/repair-orders/${order.id}/notes`, {
      content: '   ',
    }).expect(400);
  });

  it('avisa en español cuando una foto es muy pesada', async () => {
    const order = await createOrder('Con foto');

    const response = await http()
      .post(`/api/repair-orders/${order.id}/photos`)
      .set('Authorization', `Bearer ${token}`)
      .attach('files', Buffer.alloc(5 * 1024 * 1024 + 1), {
        filename: 'foto.jpg',
        contentType: 'image/jpeg',
      })
      .expect(413);

    expect(response.body).toMatchObject({
      message: 'Cada foto puede pesar como máximo 5 MB.',
    });
  });

  describe('respuesta del cliente desde el enlace', () => {
    interface Tracking {
      status: string;
      quote: { status: string; updatedAt: string };
    }

    // El límite de intentos es por IP: cada test usa una distinta.
    let ip = 0;

    beforeEach(() => {
      ip += 1;
    });

    const quotedOrder = async (amount = 45000) => {
      const order = await createOrder('Necesita presupuesto');

      await send('patch', `/repair-orders/${order.id}/quote`, {
        amount,
      }).expect(200);

      return order;
    };

    const track = async (order: CreatedOrder) =>
      (await http().get(`/api/tracking/${order.trackingToken}`).expect(200))
        .body as Tracking;

    const respond = (order: CreatedOrder, body: object) =>
      http()
        .post(`/api/tracking/${order.trackingToken}/quote-response`)
        .set('X-Forwarded-For', `10.0.0.${ip}`)
        .send(body);

    const get = async (path: string) =>
      (
        await http()
          .get(`/api${path}`)
          .set('Authorization', `Bearer ${token}`)
          .expect(200)
      ).body as Record<string, unknown>;

    it.each([
      ['APPROVED', 'IN_REPAIR'],
      ['REJECTED', 'UNREPAIRED'],
    ])('registra %s y pasa la orden a %s', async (status, orderStatus) => {
      const order = await quotedOrder();
      const before = (await get('/repair-orders/summary'))
        .clientResponses as number;
      const { quote } = await track(order);

      const response = await respond(order, {
        status,
        quoteUpdatedAt: quote.updatedAt,
      }).expect(200);

      expect(response.body).toMatchObject({
        status: orderStatus,
        quote: { status },
      });
      expect(JSON.stringify(response.body)).not.toMatch(/Ana|Paz|Admin/);

      const saved = await get(`/repair-orders/${order.id}`);

      expect(saved.quote).toMatchObject({
        respondedByClient: true,
        respondedBy: null,
      });
      expect((saved.statusHistory as unknown[]).at(-1)).toMatchObject({
        status: orderStatus,
        changedByClient: true,
        changedBy: null,
      });
      expect((await get('/repair-orders/summary')).clientResponses).toBe(
        before + 1,
      );
    });

    it('no acepta la respuesta a un presupuesto que cambió', async () => {
      const order = await quotedOrder(100);
      const { quote } = await track(order);

      await send('patch', `/repair-orders/${order.id}/quote`, {
        amount: 99000,
      }).expect(200);

      await respond(order, {
        status: 'APPROVED',
        quoteUpdatedAt: quote.updatedAt,
      }).expect(409);

      expect(await track(order)).toMatchObject({
        status: 'WAITING_APPROVAL',
        quote: { status: 'PENDING' },
      });
    });

    it('acepta una sola de dos respuestas simultáneas', async () => {
      const order = await quotedOrder();
      const { quote } = await track(order);
      const quoteUpdatedAt = quote.updatedAt;

      const responses = await Promise.all([
        respond(order, { status: 'APPROVED', quoteUpdatedAt }),
        respond(order, { status: 'REJECTED', quoteUpdatedAt }),
      ]);

      expect(responses.map((response) => response.status).sort()).toEqual([
        200, 409,
      ]);

      const { statusHistory } = await get(`/repair-orders/${order.id}`);
      expect(statusHistory).toHaveLength(3);
    });

    it('no se puede responder si la orden ya no espera aprobación', async () => {
      const order = await quotedOrder();
      const { quote } = await track(order);

      await send('patch', `/repair-orders/${order.id}/status`, {
        status: 'CANCELLED',
      }).expect(200);

      await respond(order, {
        status: 'APPROVED',
        quoteUpdatedAt: quote.updatedAt,
      }).expect(409);
      expect((await track(order)).quote.status).toBe('PENDING');
    });

    it('valida la respuesta y limita los intentos', async () => {
      const order = await quotedOrder();

      await respond(order, { status: 'PENDING' }).expect(400);

      const statuses: number[] = [];

      for (let index = 0; index < 6; index += 1) {
        statuses.push((await respond(order, {})).status);
      }

      expect(statuses.at(-1)).toBe(429);
    });

    it('si el taller cambia el presupuesto, deja de figurar como respondido', async () => {
      const order = await quotedOrder();
      const { quote } = await track(order);

      await respond(order, {
        status: 'REJECTED',
        quoteUpdatedAt: quote.updatedAt,
      }).expect(200);
      await send('patch', `/repair-orders/${order.id}/quote`, {
        amount: 30000,
      }).expect(200);

      expect((await get(`/repair-orders/${order.id}`)).quote).toMatchObject({
        status: 'PENDING',
        respondedByClient: false,
      });
    });
  });

  it('un usuario de solo lectura ve todo y no puede cambiar nada', async () => {
    const order = await createOrder('Orden de ejemplo');
    const demo = { email: 'demo@taller.test', password: 'clave-demo-1' };

    // Se crea como técnico y después se le cambia el rol.
    const created = await send('post', '/users', {
      name: 'Demo',
      ...demo,
    }).expect(201);
    const { id, role } = created.body as { id: string; role: string };
    expect(role).toBe('TECHNICIAN');

    const login = async () =>
      (
        (await http().post('/api/auth/login').send(demo).expect(201)).body as {
          accessToken: string;
        }
      ).accessToken;

    const as = (
      userToken: string,
      method: 'get' | 'post' | 'patch' | 'delete',
      path: string,
      body?: object,
    ) =>
      http()
        [method](`/api${path}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(body);

    const oldToken = await login();
    await send('patch', `/users/${id}/role`, { role: 'VIEWER' }).expect(200);
    await as(oldToken, 'get', '/clients').expect(401);

    const demoToken = await login();

    for (const path of [
      '/clients',
      '/devices',
      '/repair-orders',
      '/repair-orders/summary',
      `/repair-orders/${order.id}`,
      '/auth/me',
    ]) {
      await as(demoToken, 'get', path).expect(200);
    }
    await as(demoToken, 'get', '/users').expect(403);

    const orderPath = `/repair-orders/${order.id}`;
    const changes: ['post' | 'patch' | 'delete', string, object?][] = [
      ['post', '/clients', { firstName: 'X' }],
      ['post', '/devices'],
      ['patch', `/devices/${order.deviceId}`, { brand: 'Otra' }],
      ['post', '/repair-orders'],
      ['patch', `${orderPath}/status`, { status: 'DELIVERED' }],
      ['patch', `${orderPath}/quote`, { amount: 1 }],
      ['patch', `${orderPath}/estimated-date`],
      ['post', `${orderPath}/notes`, { content: 'hola' }],
      ['post', `${orderPath}/photos`],
      ['delete', orderPath],
      ['patch', `/users/${id}/role`, { role: 'TECHNICIAN' }],
      [
        'patch',
        '/auth/change-password',
        { currentPassword: demo.password, newPassword: 'otra-clave-1' },
      ],
    ];

    for (const [method, path, body] of changes) {
      await as(demoToken, method, path, body).expect(403);
    }

    // El admin no puede perder su rol, ni dar el de admin.
    const me = await as(token, 'get', '/auth/me').expect(200);
    const adminId = (me.body as { user: { sub: string } }).user.sub;
    await send('patch', `/users/${adminId}/role`, { role: 'VIEWER' }).expect(
      400,
    );
    await send('patch', `/users/${id}/role`, { role: 'ADMIN' }).expect(400);
  });

  describe('datos de ejemplo', () => {
    const summary = async () =>
      (
        await http()
          .get('/api/repair-orders/summary')
          .set('Authorization', `Bearer ${token}`)
          .expect(200)
      ).body as Record<string, unknown>;

    const expected = {
      clients: 7,
      devices: 8,
      total: 12,
      active: 9,
      waitingApproval: 2,
      readyForPickup: 1,
      overdue: 1,
      stale: 1,
      clientResponses: 2,
    };

    beforeEach(async () => {
      await app.get(PrismaService).$executeRaw`TRUNCATE "Client" CASCADE`;
    });

    it('carga órdenes variadas y se puede repetir para renovarlas', async () => {
      const prisma = app.get(PrismaService);
      const lastMonth = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      await seedDemoData(prisma, { now: lastMonth });
      expect(await summary()).toMatchObject({ total: 12, clientResponses: 0 });

      await seedDemoData(prisma);
      expect(await summary()).toMatchObject(expected);
    });

    it('no toca las órdenes que no son de ejemplo', async () => {
      const prisma = app.get(PrismaService);
      const order = await createOrder('Orden real');

      await expect(seedDemoData(prisma)).rejects.toThrow('--force');
      expect(await summary()).toMatchObject({ total: 1 });

      await seedDemoData(prisma, { force: true });
      await seedDemoData(prisma, { force: true });
      expect(await summary()).toMatchObject({ total: 13 });

      const saved = await prisma.repairOrder.findUnique({
        where: { id: order.id },
      });
      expect(saved).toMatchObject({ code: order.code, status: 'RECEIVED' });
    });

    it('el seguimiento de una orden de ejemplo se puede abrir', async () => {
      await seedDemoData(app.get(PrismaService));

      await http()
        .get('/api/tracking/de300000-000f-4000-8000-000000000005')
        .expect(200)
        .expect(({ body }) => {
          expect(body).toMatchObject({ status: 'WAITING_APPROVAL' });
        });
    });
  });

  describe('listado de órdenes', () => {
    interface OrderList {
      items: CreatedOrder[];
      total: number;
      overallTotal: number;
    }

    const list = async (query: Record<string, string | number>) => {
      const response = await http()
        .get('/api/repair-orders')
        .query(query)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      return response.body as OrderList;
    };

    const daysAgo = (days: number) =>
      new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const age = (id: string, data: object = {}) =>
      app.get(PrismaService).repairOrder.update({
        where: { id },
        data: { updatedAt: daysAgo(5), ...data },
      });

    beforeEach(async () => {
      await app.get(PrismaService).$executeRaw`TRUNCATE "Client" CASCADE`;
    });

    it('pagina sin repetir ni perder órdenes', async () => {
      const created: string[] = [];

      for (let index = 0; index < 5; index += 1) {
        created.push((await createOrder(`Falla número ${index}`)).id);
      }

      const pages = [
        await list({ page: 1, pageSize: 2 }),
        await list({ page: 2, pageSize: 2 }),
        await list({ page: 3, pageSize: 2 }),
      ];

      expect(pages.map((page) => page.items.length)).toEqual([2, 2, 1]);
      expect(pages[0].total).toBe(5);
      expect(
        pages.flatMap((page) => page.items.map((order) => order.id)),
      ).toEqual(created.reverse());
    });

    it('busca por palabras en cliente, equipo y problema', async () => {
      await createOrder('No enciende');
      await createOrder('Pantalla rota');

      expect((await list({ search: 'ana PAZ' })).total).toBe(2);
      expect((await list({ search: 'thinkpad pantalla' })).total).toBe(1);
      expect((await list({ search: 'inexistente' })).total).toBe(0);
      expect((await list({ search: '%' })).total).toBe(0);
      expect((await list({ search: 'pantalla' })).overallTotal).toBe(2);
    });

    it('filtra atrasadas y sin actualizar, igual que el resumen', async () => {
      const stale = await createOrder('Sin movimientos');
      const withNote = await createOrder('Con nota reciente');
      const withQuote = await createOrder('Con presupuesto reciente');
      const withPhoto = await createOrder('Con foto reciente');
      const delivered = await createOrder('Entregada y vieja');
      const overdue = await createOrder('Atrasada');

      await send('post', `/repair-orders/${withNote.id}/notes`, {
        content: 'Llamé al cliente',
      }).expect(201);
      await send('patch', `/repair-orders/${withQuote.id}/quote`, {
        amount: 100,
      }).expect(200);
      await app.get(PrismaService).repairPhoto.create({
        data: {
          repairOrderId: withPhoto.id,
          storageKey: 'e2e-photo',
          originalName: 'foto.jpg',
          mimeType: 'image/jpeg',
          size: 1,
        },
      });

      await age(stale.id);
      await age(withNote.id);
      await age(withQuote.id);
      await age(withPhoto.id);
      await age(delivered.id, {
        status: 'DELIVERED',
        estimatedCompletionDate: daysAgo(2),
      });
      await app.get(PrismaService).repairOrder.update({
        where: { id: overdue.id },
        data: { estimatedCompletionDate: daysAgo(1) },
      });

      const ids = async (filter: string) =>
        (await list({ filter })).items.map((order) => order.id);

      expect(await ids('STALE')).toEqual([stale.id]);
      expect(await ids('OVERDUE')).toEqual([overdue.id]);

      await send('patch', `/repair-orders/${overdue.id}/status`, {
        status: 'READY_FOR_PICKUP',
      }).expect(200);
      expect(await ids('OVERDUE')).toEqual([]);
      expect(await ids('DELIVERED')).toEqual([delivered.id]);

      const summary = await http()
        .get('/api/repair-orders/summary')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(summary.body).toMatchObject({
        clients: 6,
        devices: 6,
        total: 6,
        active: 5,
        waitingApproval: 1,
        readyForPickup: 1,
        overdue: 0,
        stale: 1,
      });
      expect(
        (summary.body as { recentOrders: unknown[] }).recentOrders,
      ).toHaveLength(5);
    });

    it.each([{ page: 0 }, { pageSize: 101 }, { filter: 'OTRO' }])(
      'rechaza parámetros inválidos: %j',
      (query) =>
        http()
          .get('/api/repair-orders')
          .query(query)
          .set('Authorization', `Bearer ${token}`)
          .expect(400),
    );
  });

  it('mantiene la sesión al cambiar la contraseña y cierra las demás', async () => {
    const response = await send('patch', '/auth/change-password', {
      currentPassword: admin.password,
      newPassword: 'clave-segura-2',
    }).expect(200);

    const oldToken = token;
    token = (response.body as { accessToken: string }).accessToken;

    const me = (value: string) =>
      http().get('/api/auth/me').set('Authorization', `Bearer ${value}`);

    await me(oldToken).expect(401);
    await me(token).expect(200);
  });

  it('recupera el acceso del administrador con una clave temporal', async () => {
    const users = app.get(UsersService);

    await expect(users.resetAdminPassword('otro@taller.test')).rejects.toThrow(
      'No hay un administrador con el email otro@taller.test.',
    );

    // No sirve para técnicos.
    await send('post', '/users', {
      name: 'Técnico',
      email: 'tecnico@taller.test',
      password: 'clave-segura-1',
    }).expect(201);
    await expect(
      users.resetAdminPassword('tecnico@taller.test'),
    ).rejects.toThrow('No hay un administrador');

    const reset = await users.resetAdminPassword();

    expect(reset.email).toBe(admin.email);

    await http()
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(401);

    const login = await http().post('/api/auth/login').send(reset).expect(201);

    token = (login.body as { accessToken: string }).accessToken;
  });
});
