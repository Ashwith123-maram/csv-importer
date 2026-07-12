'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Loader2, AlertTriangle, RefreshCw, XCircle } from 'lucide-react';
import { ImportResponse } from '@shared/types';

interface ProgressStepProps {
  rows: Record<string, string>[];
  filename: string;
  userId: string;
  onComplete: (data: ImportResponse) => void;
  onCancel: () => void;
}

export default function ProgressStep({ rows, filename, userId, onComplete, onCancel }: ProgressStepProps) {
  const [processed, setProcessed] = useState(0);
  const [total, setTotal] = useState(rows.length);
  const [statusMessage, setStatusMessage] = useState('Initializing AI lead mapping...');
  const [error, setError] = useState<string | null>(null);
  const [isAborted, setIsAborted] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const startImport = async () => {
    setError(null);
    setIsAborted(false);
    setProcessed(0);
    setStatusMessage('Connecting to AI API server...');

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      // Connect to local backend server
      const response = await fetch('http://localhost:5000/api/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ rows, filename, userId }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData?.error || `HTTP error! status: ${response.status}`);
      }

      if (!response.body) {
        throw new Error('Streaming response body not readable.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        
        // Save the last partial line (if any) to buffer
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.trim()) continue;

          try {
            const chunk = JSON.parse(line);
            
            if (chunk.type === 'progress') {
              setProcessed(chunk.processed);
              setTotal(chunk.total);
              setStatusMessage(chunk.message);
            } else if (chunk.type === 'result') {
              onComplete(chunk.data);
              return;
            } else if (chunk.type === 'error') {
              throw new Error(chunk.message);
            }
          } catch (e: any) {
            console.error('Failed to parse NDJSON line:', line, e);
            throw new Error(e?.message || 'Error parsing progress stream.');
          }
        }
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        setIsAborted(true);
        setStatusMessage('Import cancelled.');
      } else {
        console.error('Fetch import error:', err);
        setError(err?.message || 'Connection lost. Please check if your API server is running and try again.');
      }
    }
  };

  useEffect(() => {
    startImport();
    
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    onCancel();
  };

  const progressPercent = Math.min(100, total > 0 ? Math.round((processed / total) * 100) : 0);

  return (
    <div className="w-full max-w-2xl mx-auto animate-in fade-in duration-300">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl">
        
        {/* Active Progress View */}
        {!error && !isAborted && (
          <div className="flex flex-col items-center justify-center py-6">
            <div className="relative flex items-center justify-center mb-6">
              {/* Spinner animation */}
              <div className="absolute w-24 h-24 border-4 border-slate-800 border-t-emerald-500 rounded-full animate-spin"></div>
              <div className="flex flex-col items-center justify-center w-20 h-20 bg-slate-950 rounded-full z-10">
                <span className="text-xl font-bold text-slate-100">{progressPercent}%</span>
              </div>
            </div>

            <h3 className="text-lg font-semibold text-slate-200 text-center mb-1">
              AI CRM Mapping in Progress
            </h3>
            
            <p className="text-sm text-slate-400 font-mono bg-slate-950/60 border border-slate-850 px-4 py-2 rounded-lg text-center max-w-md w-full my-4 shadow-inner">
              {statusMessage}
            </p>

            {/* Custom styled progress bar */}
            <div className="w-full bg-slate-800 rounded-full h-3 mb-2 overflow-hidden border border-slate-700/50 mt-2">
              <div
                className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-500 ease-out"
                style={{ width: `${progressPercent}%` }}
              ></div>
            </div>

            <div className="flex justify-between w-full text-xs text-slate-500 mt-1 px-1">
              <span>Processed {processed} leads</span>
              <span>Total {total} leads</span>
            </div>

            <button
              onClick={handleCancel}
              className="mt-8 px-5 py-2 border border-slate-800 hover:border-slate-700 hover:bg-slate-800/30 text-slate-400 hover:text-slate-200 font-medium rounded-xl text-sm transition-all"
            >
              Abort Import
            </button>
          </div>
        )}

        {/* Error / Failure View */}
        {error && (
          <div className="flex flex-col items-center py-4">
            <div className="p-3 bg-red-950/30 border border-red-900/40 rounded-full text-red-400 mb-4 animate-pulse">
              <AlertTriangle className="w-10 h-10" />
            </div>

            <h3 className="text-lg font-semibold text-slate-100 mb-2">Import Failed</h3>
            
            <p className="text-sm text-slate-400 text-center max-w-md mb-6 bg-slate-950/50 border border-slate-850 p-4 rounded-xl leading-relaxed">
              {error}
            </p>

            <div className="flex gap-4 w-full max-w-md">
              <button
                onClick={onCancel}
                className="flex-1 px-5 py-2.5 bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 font-medium rounded-xl text-sm transition-all"
              >
                Go Back
              </button>
              <button
                onClick={startImport}
                className="flex-1 flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-xl text-sm transition-all shadow-lg shadow-emerald-500/10"
              >
                <RefreshCw className="w-4 h-4" />
                Retry Batches
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
