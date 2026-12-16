import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import type { Customer, MaintenanceLog, SyncOperation } from './src/types.ts';

interface ServerStore {
  customers: Customer[];
  logs: MaintenanceLog[];
  lastUpdated: string;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'wartungsprofi-db.json');

function formatDateOffset(daysOffset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function createInitialStore(): ServerStore {
  const now = new Date().toISOString();
  const customers: Customer[] = [
    {
      id: 'cust-becker-01',
      name: 'Markus Becker',
      company: 'Bäckerei Becker GmbH',
      phone: '+49 171 4829103',
      email: 'technik@baeckerei-becker.de',
      address: 'Bahnhofstraße 18, 80335 München',
      equipmentName: 'Kälteanlage Bitzer EcoStar',
      serialNumber: 'BTZ-2023-8841',
      notes: 'Zugang über den Hinterhof. Schlüssel beim Schichtleiter abholen.',
      needsReplacement: true,
      replacementParts: 'Expansionsventil & Trocknerpatrone (Typ Danfoss TE2)',
      reminderDate: formatDateOffset(-2),
      reminderLeadDays: 3,
      lastMaintenanceDate: formatDateOffset(-180),
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    },
    {
      id: 'cust-hoffmann-02',
      name: 'Sabine Hoffmann',
      company: 'Praxis Dr. Hoffmann',
      phone: '+49 176 9203841',
      email: 'empfang@praxis-hoffmann.de',
      address: 'Leopoldstraße 64, 80802 München',
      equipmentName: 'Wärmepumpe Viessmann Vitocal 200-S',
      serialNumber: 'VSM-7721-903A',
      notes: 'Wartung bevorzugt mittwochs ab 13:00 Uhr außerhalb der Sprechzeiten.',
      needsReplacement: true,
      replacementParts: 'Magnetitabscheider-Dichtungssatz & Luftfilter F7',
      reminderDate: formatDateOffset(0),
      reminderLeadDays: 5,
      lastMaintenanceDate: formatDateOffset(-95),
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    },
    {
      id: 'cust-weber-03',
      name: 'Thomas Weber',
      company: 'Weber Metallbau',
      phone: '+49 151 3392014',
      email: 't.weber@weber-metallbau.de',
      address: 'Gewerbering 11, 85748 Garching',
      equipmentName: 'Kompressor Atlas Copco GA 15',
      serialNumber: 'AC-15-40291',
      notes: 'Jährliche Öl- und Riemenprüfung dokumentieren.',
      needsReplacement: false,
      replacementParts: '',
      reminderDate: formatDateOffset(45),
      reminderLeadDays: 7,
      lastMaintenanceDate: formatDateOffset(-14),
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    },
  ];

  const logs: MaintenanceLog[] = [
    {
      id: 'log-becker-01',
      customerId: 'cust-becker-01',
      date: formatDateOffset(-180),
      title: 'Halbjahresinspektion Kühlanlage',
      notes: 'Kältemitteldruck geprüft, Kondensator gereinigt. Leichte Vereisung am Expansionsventil festgestellt — Austausch für nächste Wartung vorgemerkt.',
      partsReplaced: 'Luftansaugfilter gereinigt',
      needsFollowUpReplacement: true,
      followUpParts: 'Expansionsventil & Trocknerpatrone (Typ Danfoss TE2)',
      nextReminderDate: formatDateOffset(-2),
      photos: [],
      technicianName: 'Service-Techniker',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    },
    {
      id: 'log-hoffmann-02',
      customerId: 'cust-hoffmann-02',
      date: formatDateOffset(-95),
      title: 'Regelwartung Heizkreislauf',
      notes: 'Anlagendruck auf 1,8 bar eingestellt. Dichtung am Magnetitabscheider zeigt leichte Alterungsspuren.',
      partsReplaced: 'Entlüfterventil gereinigt',
      needsFollowUpReplacement: true,
      followUpParts: 'Magnetitabscheider-Dichtungssatz & Luftfilter F7',
      nextReminderDate: formatDateOffset(0),
      photos: [],
      technicianName: 'Service-Techniker',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    },
    {
      id: 'log-weber-03',
      customerId: 'cust-weber-03',
      date: formatDateOffset(-14),
      title: 'Ölwechsel & Keilriemenkontrolle',
      notes: 'Kompressoröl vollständig gewechselt, Sicherheitsventil getestet. Keine Auffälligkeiten.',
      partsReplaced: '4L Kompressoröl Roto-Inject, Ölfilterpatrone',
      needsFollowUpReplacement: false,
      followUpParts: '',
      nextReminderDate: formatDateOffset(45),
      photos: [],
      technicianName: 'Service-Techniker',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    },
  ];

  return {
    customers,
    logs,
    lastUpdated: now,
  };
}

function loadStore(): ServerStore {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialStore();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as ServerStore;
    return {
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      lastUpdated: parsed.lastUpdated || new Date().toISOString(),
    };
  } catch {
    const fallback = createInitialStore();
    fs.writeFileSync(DB_FILE, JSON.stringify(fallback, null, 2), 'utf-8');
    return fallback;
  }
}

function saveStore(store: ServerStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

async function startServer(): Promise<void> {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '30mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, serverTime: new Date().toISOString() });
  });

  app.get('/api/state', (_req, res) => {
    const store = loadStore();
    res.json({
      customers: store.customers,
      logs: store.logs,
      serverTime: new Date().toISOString(),
    });
  });

  app.post('/api/sync', (req, res) => {
    const body = req.body as { operations?: SyncOperation[] };
    const operations = Array.isArray(body?.operations) ? body.operations : [];
    const store = loadStore();
    const syncedIds: string[] = [];

    const customerMap = new Map<string, Customer>(
      store.customers.map((c) => [c.id, c])
    );
    const logMap = new Map<string, MaintenanceLog>(
      store.logs.map((l) => [l.id, l])
    );

    for (const op of operations) {
      if (!op || !op.id || !op.entity || !op.entityId) continue;

      if (op.entity === 'customer') {
        const existing = customerMap.get(op.entityId);
        if (op.action === 'upsert' && op.payload) {
          const incoming = op.payload as Customer;
          if (!existing || incoming.updatedAt >= existing.updatedAt) {
            customerMap.set(op.entityId, incoming);
          }
        } else if (op.action === 'delete') {
          if (!existing || op.timestamp >= existing.updatedAt) {
            if (existing) {
              customerMap.set(op.entityId, {
                ...existing,
                deletedAt: op.timestamp,
                updatedAt: op.timestamp,
              });
            }
          }
        }
        syncedIds.push(op.id);
      } else if (op.entity === 'log') {
        const existing = logMap.get(op.entityId);
        if (op.action === 'upsert' && op.payload) {
          const incoming = op.payload as MaintenanceLog;
          if (!existing || incoming.updatedAt >= existing.updatedAt) {
            logMap.set(op.entityId, incoming);
          }
        } else if (op.action === 'delete') {
          if (!existing || op.timestamp >= existing.updatedAt) {
            if (existing) {
              logMap.set(op.entityId, {
                ...existing,
                deletedAt: op.timestamp,
                updatedAt: op.timestamp,
              });
            }
          }
        }
        syncedIds.push(op.id);
      }
    }

    const now = new Date().toISOString();
    const nextStore: ServerStore = {
      customers: Array.from(customerMap.values()),
      logs: Array.from(logMap.values()),
      lastUpdated: now,
    };

    saveStore(nextStore);

    res.json({
      customers: nextStore.customers,
      logs: nextStore.logs,
      syncedIds,
      serverTime: now,
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`WartungsProfi server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
