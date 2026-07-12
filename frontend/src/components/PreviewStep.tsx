'use client';

import React, { useState, useEffect } from 'react';
import Papa from 'papaparse';
import { Eye, ArrowRight, XCircle, FileSpreadsheet, Loader2 } from 'lucide-react';

interface PreviewStepProps {
  file: File;
  onConfirm: (parsedRows: Record<string, string>[]) => void;
  onCancel: () => void;
}

export default function PreviewStep({ file, onConfirm, onCancel }: PreviewStepProps) {
  const [loading, setLoading] = useState(true);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [previewRows, setPreviewRows] = useState<Record<string, string>[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: 'greedy',
      complete: (results) => {
        if (results.errors.length > 0 && results.data.length === 0) {
          setError('Failed to parse the CSV file. Please make sure it is valid.');
          setLoading(false);
          return;
        }

        const data = results.data;
        if (data.length === 0) {
          setError('The uploaded CSV file contains no rows.');
          setLoading(false);
          return;
        }

        // Get headers from first item keys
        const firstItem = data[0];
        const csvHeaders = Object.keys(firstItem);

        setHeaders(csvHeaders);
        setRows(data);
        // Preview only the first 50 rows for frontend performance
        setPreviewRows(data.slice(0, 50));
        setLoading(false);
      },
      error: (err) => {
        setError(`CSV Parsing Error: ${err.message}`);
        setLoading(false);
      },
    });
  }, [file]);

  if (loading) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 shadow-2xl flex flex-col items-center justify-center min-h-[300px]">
        <Loader2 className="w-10 h-10 text-emerald-500 animate-spin mb-4" />
        <p className="text-slate-300 font-medium">Parsing CSV lead file...</p>
        <p className="text-xs text-slate-500 mt-1">Reading data client-side...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl max-w-xl mx-auto">
        <div className="flex items-center gap-3 text-red-400 mb-4">
          <XCircle className="w-8 h-8" />
          <h3 className="text-lg font-semibold">Parsing Error</h3>
        </div>
        <p className="text-slate-300 text-sm mb-6 bg-red-950/20 border border-red-900/50 p-4 rounded-lg">
          {error}
        </p>
        <div className="flex gap-4">
          <button
            onClick={onCancel}
            className="px-5 py-2.5 bg-slate-800 text-slate-200 hover:bg-slate-700 font-medium rounded-xl transition-all w-full"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto animate-in fade-in duration-300">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-col gap-6">
        
        {/* Info Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800/80 pb-5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-100">{file.name}</h2>
              <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                <span>Total records parsed: <strong className="text-slate-200">{rows.length}</strong></span>
                <span>•</span>
                <span>Columns: <strong className="text-slate-200">{headers.length}</strong></span>
              </p>
            </div>
          </div>

          <div className="flex gap-3 w-full sm:w-auto">
            <button
              onClick={onCancel}
              className="flex-1 sm:flex-none px-4 py-2 border border-slate-800 hover:border-slate-700 bg-slate-950/40 text-slate-400 hover:text-slate-200 font-medium rounded-xl text-sm transition-all"
            >
              Cancel & Re-upload
            </button>
            <button
              onClick={() => onConfirm(rows)}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-xl text-sm transition-all shadow-lg shadow-emerald-500/10 hover:shadow-emerald-500/20"
            >
              Confirm Import
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Preview Notice */}
        {rows.length > 50 && (
          <div className="text-xs text-amber-400 bg-amber-950/20 border border-amber-900/50 rounded-lg px-4 py-2.5 flex items-center gap-2">
            <Eye className="w-4 h-4 shrink-0" />
            <span>Showing the first 50 rows for preview. All {rows.length} rows will be processed by the LLM.</span>
          </div>
        )}

        {/* Table Container */}
        <div className="relative border border-slate-800 bg-slate-950/50 rounded-xl overflow-hidden max-h-[450px] overflow-y-auto overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-950/90 border-b border-slate-800 text-slate-300 uppercase tracking-wider font-semibold sticky top-0 backdrop-blur z-10">
                <th className="px-4 py-3 text-center w-12 border-r border-slate-800 bg-slate-950">#</th>
                {headers.map((header) => (
                  <th key={header} className="px-4 py-3 min-w-[150px] border-r border-slate-800/60 last:border-r-0">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40 text-slate-400">
              {previewRows.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-900/40 transition-colors duration-150">
                  <td className="px-4 py-2.5 text-center font-mono text-slate-600 border-r border-slate-800 bg-slate-950/20">
                    {idx + 1}
                  </td>
                  {headers.map((header) => (
                    <td key={header} className="px-4 py-2.5 border-r border-slate-800/20 last:border-r-0 truncate max-w-[250px]">
                      {row[header] || <em className="text-slate-700">null</em>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
