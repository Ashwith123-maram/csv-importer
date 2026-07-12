// shared/types.ts
export type ActiveTab = 'dashboard' | 'import' | 'leads' | 'settings';

export interface CrmRecord {
  created_at?: string;
  name?: string;
  email?: string;
  country_code?: string;
  mobile_without_country_code?: string;
  company?: string;
  city?: string;
  state?: string;
  country?: string;
  lead_owner?: string;
  crm_status?: 'GOOD_LEAD_FOLLOW_UP' | 'DID_NOT_CONNECT' | 'BAD_LEAD' | 'SALE_DONE' | '';
  data_source?: 'leads_on_demand' | 'meridian_tower' | 'eden_park' | 'varah_swamy' | 'sarjapur_plots' | '';
  possession_time?: string;
  description?: string;
  crm_note?: string;
}

export interface SkippedRecord {
  rowNumber: number;
  rowData: Record<string, string>;
  reason: string;
}

export interface ImportResponse {
  importId: string;
  imported: CrmRecord[];
  skipped: SkippedRecord[];
  totalImported: number;
  totalSkipped: number;
}

export interface ImportHistoryItem {
  id: string;
  filename: string;
  timestamp: string;
  createdBy?: string;
  importedCount: number;
  skippedCount: number;
  imported: CrmRecord[];
  skipped: SkippedRecord[];
  totalImported: number;
  totalSkipped: number;
}