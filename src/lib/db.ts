import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Customer, MaintenanceLog, SyncOperation } from '../types';

interface WartungsProfiDB extends DBSchema {
  customers: {
    key: string;
    value: Customer;
  };
  logs: {
    key: string;
    value: MaintenanceLog;
  };
  syncQueue: {
    key: string;
    value: SyncOperation;
  };
  meta: {
    key: string;
    value: { key: string; value: string };
  };
}

let dbPromise: Promise<IDBPDatabase<WartungsProfiDB>> | null = null;

function getDB(): Promise<IDBPDatabase<WartungsProfiDB>> {
  if (!dbPromise) {
    dbPromise = openDB<WartungsProfiDB>('wartungsprofi-db', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('customers')) {
          db.createObjectStore('customers', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('logs')) {
          db.createObjectStore('logs', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('syncQueue')) {
          db.createObjectStore('syncQueue', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

export async function getAllCustomers(): Promise<Customer[]> {
  const db = await getDB();
  const all = await db.getAll('customers');
  return all.filter((c) => !c.deletedAt);
}

export async function getAllLogs(): Promise<MaintenanceLog[]> {
  const db = await getDB();
  const all = await db.getAll('logs');
  return all.filter((l) => !l.deletedAt);
}

export async function getPendingSyncOps(): Promise<SyncOperation[]> {
  const db = await getDB();
  return db.getAll('syncQueue');
}

export async function saveCustomerLocal(customer: Customer): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['customers', 'syncQueue'], 'readwrite');
  await tx.objectStore('customers').put(customer);
  const op: SyncOperation = {
    id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    entity: 'customer',
    action: 'upsert',
    entityId: customer.id,
    payload: customer,
    timestamp: customer.updatedAt,
  };
  await tx.objectStore('syncQueue').put(op);
  await tx.done;
}

export async function deleteCustomerLocal(customer: Customer): Promise<void> {
  const db = await getDB();
  const now = new Date().toISOString();
  const deleted: Customer = {
    ...customer,
    deletedAt: now,
    updatedAt: now,
  };
  const tx = db.transaction(['customers', 'syncQueue'], 'readwrite');
  await tx.objectStore('customers').put(deleted);
  const op: SyncOperation = {
    id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    entity: 'customer',
    action: 'delete',
    entityId: customer.id,
    payload: deleted,
    timestamp: now,
  };
  await tx.objectStore('syncQueue').put(op);
  await tx.done;
}

export async function saveLogLocal(log: MaintenanceLog): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['logs', 'syncQueue'], 'readwrite');
  await tx.objectStore('logs').put(log);
  const op: SyncOperation = {
    id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    entity: 'log',
    action: 'upsert',
    entityId: log.id,
    payload: log,
    timestamp: log.updatedAt,
  };
  await tx.objectStore('syncQueue').put(op);
  await tx.done;
}

export async function deleteLogLocal(log: MaintenanceLog): Promise<void> {
  const db = await getDB();
  const now = new Date().toISOString();
  const deleted: MaintenanceLog = {
    ...log,
    deletedAt: now,
    updatedAt: now,
  };
  const tx = db.transaction(['logs', 'syncQueue'], 'readwrite');
  await tx.objectStore('logs').put(deleted);
  const op: SyncOperation = {
    id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    entity: 'log',
    action: 'delete',
    entityId: log.id,
    payload: deleted,
    timestamp: now,
  };
  await tx.objectStore('syncQueue').put(op);
  await tx.done;
}

export async function applyServerSnapshot(
  customers: Customer[],
  logs: MaintenanceLog[],
  syncedOpIds: string[],
  serverTime: string
): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['customers', 'logs', 'syncQueue', 'meta'], 'readwrite');

  // Remove acknowledged operations from syncQueue
  const queueStore = tx.objectStore('syncQueue');
  for (const opId of syncedOpIds) {
    await queueStore.delete(opId);
  }

  // Merge server state with any still-unacknowledged local ops
  const remainingOps = await queueStore.getAll();
  const pendingCustomerIds = new Set(
    remainingOps.filter((o) => o.entity === 'customer').map((o) => o.entityId)
  );
  const pendingLogIds = new Set(
    remainingOps.filter((o) => o.entity === 'log').map((o) => o.entityId)
  );

  const customerStore = tx.objectStore('customers');
  for (const c of customers) {
    if (!pendingCustomerIds.has(c.id)) {
      await customerStore.put(c);
    }
  }

  const logStore = tx.objectStore('logs');
  for (const l of logs) {
    if (!pendingLogIds.has(l.id)) {
      await logStore.put(l);
    }
  }

  await tx.objectStore('meta').put({ key: 'lastSyncAt', value: serverTime });
  await tx.done;
}

export async function getMetaValue(key: string): Promise<string | null> {
  const db = await getDB();
  const record = await db.get('meta', key);
  return record ? record.value : null;
}

export async function setMetaValue(key: string, value: string): Promise<void> {
  const db = await getDB();
  await db.put('meta', { key, value });
}
