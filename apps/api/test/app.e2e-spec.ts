import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from './../src/app.module';
import { configureApp } from './../src/configure-app';
import { PrismaService } from './../src/database/prisma.service';

interface CreatedOrder {
  id: string;
  code: string;
  status: string;
  trackingToken: string;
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
});
