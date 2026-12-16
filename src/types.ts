export interface MaintenancePhoto {
  id: string;
  dataUrl: string;
  caption: string;
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  company: string;
  phone: string;
  email: string;
  address: string;
  equipmentName: string;
  serialNumber: string;
  notes: string;
  needsReplacement: boolean;
  replacementParts: string;
  reminderDate: string | null; // YYYY-MM-DD
  reminderLeadDays: number;
  lastMaintenanceDate: string | null; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface MaintenanceLog {
  id: string;
  customerId: string;
  date: string; // YYYY-MM-DD
  title: string;
  notes: string;
  partsReplaced: string;
  needsFollowUpReplacement: boolean;
  followUpParts: string;
  nextReminderDate: string | null;
  photos: MaintenancePhoto[];
  technicianName: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface SyncOperation {
  id: string;
  entity: 'customer' | 'log';
  action: 'upsert' | 'delete';
  entityId: string;
  payload: Customer | MaintenanceLog | null;
  timestamp: string;
}

export interface SyncResponse {
  customers: Customer[];
  logs: MaintenanceLog[];
  syncedIds: string[];
  serverTime: string;
}

export type ReminderSeverity = 'overdue' | 'due_today' | 'upcoming' | 'scheduled' | 'none';

export interface ReminderStatus {
  severity: ReminderSeverity;
  daysUntil: number | null;
  label: string;
}
