import * as fs from 'fs';
import * as path from 'path';
import { ImportHistoryItem } from '../../../shared/types';

const DATA_DIR = path.join(__dirname, '../../data');
const DB_FILE = path.join(DATA_DIR, 'imports.json');

// Ensure database directory and file exist
function initializeDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify([], null, 2), 'utf-8');
  }
}

export function getHistory(): ImportHistoryItem[] {
  initializeDb();
  try {
    const data = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(data) as ImportHistoryItem[];
  } catch (error) {
    console.error('Error reading imports history database:', error);
    return [];
  }
}

export function saveHistory(history: ImportHistoryItem[]): void {
  initializeDb();
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(history, null, 2), 'utf-8');
  } catch (error) {
    console.error('Error writing to imports history database:', error);
  }
}

export function addHistoryItem(item: ImportHistoryItem): void {
  const history = getHistory();
  // Insert at the beginning so newer imports are shown first
  history.unshift(item);
  saveHistory(history);
}
