import type { QuoteStatus, RepairStatus } from '../generated/prisma/enums';

export interface DemoClient {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  notes?: string;
}

export interface DemoDevice {
  client: number;
  type: string;
  brand: string;
  model: string;
  serialNumber?: string;
  accessories?: string;
  initialCondition?: string;
}

/** Los tiempos son días hacia atrás desde que se cargan los datos. */
export interface DemoOrder {
  suffix: string;
  device: number;
  issue: string;
  history: { status: RepairStatus; daysAgo: number; byClient?: boolean }[];
  diagnosis?: { text: string; daysAgo: number };
  quote?: {
    amount: number;
    description: string;
    status: QuoteStatus;
    daysAgo: number;
    respondedDaysAgo?: number;
    byClient?: boolean;
  };
  notes?: { content: string; daysAgo: number }[];
  /** Días desde hoy; negativo si ya pasó. */
  estimatedInDays?: number;
}

// Teléfonos sin código de área a propósito: así el botón de WhatsApp
// no abre el chat de una persona real.
export const demoClients: DemoClient[] = [
  {
    firstName: 'Martina',
    lastName: 'Ferreyra',
    phone: '5555-0101',
    email: 'martina@example.com',
    notes: 'Prefiere que le escriban por la tarde.',
  },
  { firstName: 'Diego', lastName: 'Molina', phone: '5555-0102' },
  {
    firstName: 'Carla',
    lastName: 'Benítez',
    phone: '5555-0103',
    email: 'carla@example.com',
    notes: 'Estudio contable. Necesita factura.',
  },
  { firstName: 'Tomás', lastName: 'Quiroga', phone: '5555-0104' },
  {
    firstName: 'Lucía',
    lastName: 'Arce',
    phone: '5555-0105',
    email: 'lucia@example.com',
  },
  { firstName: 'Hernán', lastName: 'Vega', phone: '5555-0106' },
  { firstName: 'Sofía', lastName: 'Paredes', phone: '5555-0107' },
];

export const demoDevices: DemoDevice[] = [
  {
    client: 0,
    type: 'Notebook',
    brand: 'Lenovo',
    model: 'ThinkPad T480',
    serialNumber: 'DEMO-0001',
    accessories: 'Cargador original y funda',
    initialCondition: 'Rayones leves en la tapa',
  },
  {
    client: 1,
    type: 'Celular',
    brand: 'Samsung',
    model: 'Galaxy A54',
    initialCondition: 'Pantalla astillada en la esquina superior',
  },
  {
    client: 2,
    type: 'PC de escritorio',
    brand: 'Dell',
    model: 'OptiPlex 7050',
    serialNumber: 'DEMO-0003',
    accessories: 'Cable de alimentación',
  },
  {
    client: 2,
    type: 'Impresora',
    brand: 'HP',
    model: 'LaserJet M110w',
  },
  {
    client: 3,
    type: 'Consola',
    brand: 'Sony',
    model: 'PlayStation 4 Slim',
    accessories: 'Un joystick y cable HDMI',
  },
  {
    client: 4,
    type: 'Notebook',
    brand: 'Apple',
    model: 'MacBook Air M1',
    serialNumber: 'DEMO-0006',
    accessories: 'Cargador',
    initialCondition: 'Marcas de líquido cerca del teclado',
  },
  {
    client: 5,
    type: 'Monitor',
    brand: 'LG',
    model: '24MK430',
  },
  {
    client: 6,
    type: 'Tablet',
    brand: 'Samsung',
    model: 'Galaxy Tab A8',
    accessories: 'Funda',
  },
];

export const demoOrders: DemoOrder[] = [
  {
    suffix: 'A10F3C',
    device: 5,
    issue: 'Se volcó café sobre el teclado y dejó de encender.',
    history: [{ status: 'RECEIVED', daysAgo: 0.1 }],
    estimatedInDays: 5,
  },
  {
    suffix: 'B27D41',
    device: 3,
    issue: 'Las hojas salen con una línea negra vertical.',
    history: [{ status: 'RECEIVED', daysAgo: 1 }],
    notes: [{ content: 'Dejó una hoja de muestra con la falla.', daysAgo: 1 }],
    estimatedInDays: 6,
  },
  {
    suffix: 'C5E290',
    device: 0,
    issue: 'Se apaga sola después de unos 20 minutos de uso.',
    history: [
      { status: 'RECEIVED', daysAgo: 2.5 },
      { status: 'IN_DIAGNOSIS', daysAgo: 1.2 },
    ],
    notes: [
      {
        content: 'Llega a 98 °C con carga. Revisar ventilador y pasta térmica.',
        daysAgo: 1,
      },
    ],
    estimatedInDays: 3,
  },
  {
    suffix: 'D803AB',
    device: 6,
    issue: 'La imagen parpadea y a veces queda en negro.',
    history: [
      { status: 'RECEIVED', daysAgo: 7 },
      { status: 'IN_DIAGNOSIS', daysAgo: 5 },
    ],
    notes: [{ content: 'Con otro cable y otra PC hace lo mismo.', daysAgo: 5 }],
    estimatedInDays: 2,
  },
  {
    suffix: 'E61C78',
    device: 1,
    issue: 'Pantalla rota después de una caída. El táctil funciona a medias.',
    history: [
      { status: 'RECEIVED', daysAgo: 3 },
      { status: 'IN_DIAGNOSIS', daysAgo: 2 },
      { status: 'WAITING_APPROVAL', daysAgo: 1 },
    ],
    diagnosis: {
      text: 'Módulo de pantalla dañado. La placa y la batería están bien.',
      daysAgo: 1.1,
    },
    quote: {
      amount: 145000,
      description:
        'Cambio de módulo con marco y mano de obra. 90 días de garantía.',
      status: 'PENDING',
      daysAgo: 1,
    },
    estimatedInDays: 4,
  },
  {
    suffix: 'F94B02',
    device: 7,
    issue: 'No carga. Probó con dos cargadores distintos.',
    history: [
      { status: 'RECEIVED', daysAgo: 4 },
      { status: 'IN_DIAGNOSIS', daysAgo: 3 },
      { status: 'WAITING_APPROVAL', daysAgo: 0.3 },
    ],
    diagnosis: { text: 'Conector de carga sulfatado.', daysAgo: 0.4 },
    quote: {
      amount: 38000,
      description: 'Cambio del conector de carga y limpieza.',
      status: 'PENDING',
      daysAgo: 0.3,
    },
    estimatedInDays: 3,
  },
  {
    suffix: '17A6DE',
    device: 2,
    issue: 'Tarda más de diez minutos en iniciar y se cuelga seguido.',
    history: [
      { status: 'RECEIVED', daysAgo: 5 },
      { status: 'IN_DIAGNOSIS', daysAgo: 4 },
      { status: 'WAITING_APPROVAL', daysAgo: 3 },
      { status: 'IN_REPAIR', daysAgo: 0.8, byClient: true },
    ],
    diagnosis: {
      text: 'Disco mecánico con sectores dañados. Los datos se pueden recuperar.',
      daysAgo: 3.1,
    },
    quote: {
      amount: 98000,
      description: 'SSD de 480 GB, copia de datos e instalación del sistema.',
      status: 'APPROVED',
      daysAgo: 3,
      respondedDaysAgo: 0.8,
      byClient: true,
    },
    notes: [
      {
        content: 'Copia de datos terminada. Falta instalar el SSD.',
        daysAgo: 0.2,
      },
    ],
    estimatedInDays: 2,
  },
  {
    suffix: '28F5C1',
    device: 4,
    issue: 'Hace mucho ruido y se apaga cuando se calienta.',
    history: [
      { status: 'RECEIVED', daysAgo: 9 },
      { status: 'IN_DIAGNOSIS', daysAgo: 8 },
      { status: 'WAITING_APPROVAL', daysAgo: 7 },
      { status: 'IN_REPAIR', daysAgo: 6 },
    ],
    diagnosis: {
      text: 'Ventilador trabado y pasta térmica seca.',
      daysAgo: 7.1,
    },
    quote: {
      amount: 62000,
      description: 'Cambio de ventilador, limpieza completa y pasta térmica.',
      status: 'APPROVED',
      daysAgo: 7,
      respondedDaysAgo: 6,
    },
    notes: [
      { content: 'El proveedor demoró el ventilador.', daysAgo: 4 },
      { content: 'Llegó el repuesto. Se arma hoy.', daysAgo: 0.5 },
    ],
    estimatedInDays: -1,
  },
  {
    suffix: '39D07E',
    device: 0,
    issue: 'Algunas teclas no responden.',
    history: [
      { status: 'RECEIVED', daysAgo: 12 },
      { status: 'IN_DIAGNOSIS', daysAgo: 11 },
      { status: 'WAITING_APPROVAL', daysAgo: 10 },
      { status: 'IN_REPAIR', daysAgo: 9 },
      { status: 'READY_FOR_PICKUP', daysAgo: 1.5 },
    ],
    diagnosis: {
      text: 'Teclado dañado. Se reemplaza completo.',
      daysAgo: 10.1,
    },
    quote: {
      amount: 74000,
      description: 'Teclado en español y mano de obra.',
      status: 'APPROVED',
      daysAgo: 10,
      respondedDaysAgo: 9,
    },
    estimatedInDays: 1,
  },
  {
    suffix: '4B8E15',
    device: 1,
    issue: 'La batería dura menos de dos horas.',
    history: [
      { status: 'RECEIVED', daysAgo: 38 },
      { status: 'IN_DIAGNOSIS', daysAgo: 37 },
      { status: 'WAITING_APPROVAL', daysAgo: 37 },
      { status: 'IN_REPAIR', daysAgo: 36 },
      { status: 'READY_FOR_PICKUP', daysAgo: 35 },
      { status: 'DELIVERED', daysAgo: 34 },
    ],
    diagnosis: { text: 'Batería al 61 % de su capacidad.', daysAgo: 37.1 },
    quote: {
      amount: 52000,
      description: 'Batería nueva y colocación.',
      status: 'APPROVED',
      daysAgo: 37,
      respondedDaysAgo: 36,
    },
  },
  {
    suffix: '5CA932',
    device: 3,
    issue: 'No toma papel de la bandeja.',
    history: [
      { status: 'RECEIVED', daysAgo: 21 },
      { status: 'IN_DIAGNOSIS', daysAgo: 20 },
      { status: 'WAITING_APPROVAL', daysAgo: 20 },
      { status: 'IN_REPAIR', daysAgo: 18 },
      { status: 'READY_FOR_PICKUP', daysAgo: 17 },
      { status: 'DELIVERED', daysAgo: 15 },
    ],
    diagnosis: { text: 'Rodillo de arrastre gastado.', daysAgo: 20.1 },
    quote: {
      amount: 29000,
      description: 'Rodillo nuevo y limpieza interna.',
      status: 'APPROVED',
      daysAgo: 20,
      respondedDaysAgo: 18,
      byClient: true,
    },
  },
  {
    suffix: '6E13F4',
    device: 6,
    issue: 'No enciende después de un corte de luz.',
    history: [
      { status: 'RECEIVED', daysAgo: 6 },
      { status: 'IN_DIAGNOSIS', daysAgo: 5 },
      { status: 'WAITING_APPROVAL', daysAgo: 4 },
      { status: 'UNREPAIRED', daysAgo: 1.7, byClient: true },
    ],
    diagnosis: { text: 'Fuente y placa principal quemadas.', daysAgo: 4.1 },
    quote: {
      amount: 118000,
      description: 'Cambio de fuente y placa principal.',
      status: 'REJECTED',
      daysAgo: 4,
      respondedDaysAgo: 1.7,
      byClient: true,
    },
    notes: [{ content: 'Le convenía comprar uno nuevo.', daysAgo: 1.6 }],
  },
];
