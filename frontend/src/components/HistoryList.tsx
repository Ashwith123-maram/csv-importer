'use client';

import React, { useState, useEffect } from 'react';
import { History, Calendar, FileText, ChevronRight, Loader2, RefreshCw } from 'lucide-react';
import { ImportHistoryItem } from '@shared/types';

interface HistoryListProps {
  onSelectHistoryItem: (item: ImportHistoryItem) => void;
  refreshTrigger: number;
  userId: string;
}

export default function HistoryList({ onSelectHistoryItem, refreshTrigger, userId }: HistoryListProps) {
  const [history, setHistory] = useState<ImportHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const url = new URL('http://localhost:5000/api/history');
      if (userId) url.searchParams.set('userId', userId);
      const response = await fetch(url.toString());
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      setHistory(data || []);
    } catch (err: any) {
      console.error('Failed to fetch history:', err);
      setError('Could not connect to API server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [refreshTrigger, userId]);

  if (loading) {
    return (
      <div className="border border-neutral-900 bg-neutral-950/20 rounded p-6 flex items-center justify-center min-h-[140px]">
        <Loader2 className="w-4 h-4 animate-spin mr-2 text-current" />
        <span className="text-xs font-mono opacity-60">Loading import logs...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="border border-neutral-950 bg-neutral-500/5 rounded p-5 flex flex-col items-center justify-center text-center min-h-[140px]">
        <p className="text-xs font-mono opacity-60 mb-3">{error}</p>
        <button
          onClick={fetchHistory}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-black dark:bg-white text-white dark:text-black rounded border border-neutral-800 text-xs font-mono transition-opacity hover:opacity-90"
        >
          <RefreshCw className="w-3 h-3" />
          Reconnect Node
        </button>
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <div className="border border-neutral-900 bg-neutral-950/10 rounded p-6 text-center flex flex-col items-center justify-center gap-2 min-h-[140px]">
        <div className="p-2 border border-neutral-800 rounded bg-neutral-500/5 opacity-40">
          <History className="w-4 h-4" />
        </div>
        <p className="text-xs font-bold uppercase tracking-wider opacity-70">No Pipeline Records</p>
        <p className="text-[11px] opacity-40 max-w-[240px] leading-relaxed">
          Upload and confirm a raw spreadsheet dataset to map your first structural cache history item.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center border-b border-neutral-950 pb-2">
        <h3 className="text-xs font-bold uppercase tracking-wider flex items-center gap-2">
          <History className="w-3.5 h-3.5 opacity-70" />
          Past Imports History
        </h3>
        <button
          onClick={fetchHistory}
          className="p-1 border border-transparent hover:border-neutral-800 rounded transition-colors opacity-60 hover:opacity-100"
          title="Refresh Historical Cache Records"
        >
          <RefreshCw className="w-3 h-3" />
        </button>
      </div>

      <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-1">
        {history.map((item) => (
          <div
            key={item.id}
            onClick={() => onSelectHistoryItem(item)}
            className="group flex justify-between items-center border border-neutral-900 bg-neutral-500/5 hover:bg-neutral-500/10 p-3 rounded cursor-pointer transition-all duration-150"
          >
            <div className="flex items-start gap-3 overflow-hidden">
              <div className="p-2 border border-neutral-800 rounded bg-neutral-950/40 opacity-70 group-hover:opacity-100 transition-opacity">
                <FileText className="w-3.5 h-3.5" />
              </div>
              <div className="overflow-hidden">
                <h4 className="text-xs font-bold truncate pr-2 group-hover:underline transition-all">
                  {item.filename}
                </h4>
                <div className="flex flex-col gap-1 mt-1">
                  <div className="flex items-center gap-1 text-[10px] opacity-40">
                    <Calendar className="w-3 h-3" />
                    <span>
                      {new Date(item.timestamp).toLocaleString(undefined, {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                  {item.createdBy && (
                    <div className="text-[10px] opacity-30">Created by {item.createdBy}</div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="text-right font-mono">
                <div className="text-xs font-bold">+{item.importedCount ?? item.totalImported ?? 0}</div>
                <div className="text-[9px] opacity-40">skipped: {item.skippedCount ?? item.totalSkipped ?? 0}</div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 opacity-40 group-hover:opacity-100 transition-transform group-hover:translate-x-0.5" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}