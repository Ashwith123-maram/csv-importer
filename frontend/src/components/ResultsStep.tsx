'use client';

import React, { useState } from 'react';
import { CheckCircle2, XCircle, ChevronDown, ChevronUp, Download, PlusCircle, ArrowLeft } from 'lucide-react';
import { ImportResponse, CrmRecord, SkippedRecord } from '@shared/types';

interface ResultsStepProps {
  data: ImportResponse;
  filename: string;
  onReset: () => void;
}

export default function ResultsStep({ data, filename, onReset }: ResultsStepProps) {
  const [showSkipped, setShowSkipped] = useState(false);
  const [activeTab, setActiveTab] = useState<'imported' | 'skipped'>('imported');

  const { imported, skipped, totalImported, totalSkipped } = data;
  const totalLeads = totalImported + totalSkipped;

  // Small helper: never let a possibly-missing string field crash a render
  const safe = (val: string | null | undefined): string => val || '';

  // Status badge styling helper
  const getStatusBadge = (status: string | null | undefined) => {
    switch (status) {
      case 'SALE_DONE':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'GOOD_LEAD_FOLLOW_UP':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'DID_NOT_CONNECT':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'BAD_LEAD':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      default:
        return 'bg-slate-800 text-slate-400 border-slate-700/50';
    }
  };

  const getSourceBadge = (source: string | null | undefined) => {
    if (!source) return 'bg-slate-800 text-slate-500 border-slate-700/50';
    return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
  };

  // Safely parse a date string; return empty string instead of "Invalid Date"
  const formatDate = (value: string | null | undefined): string => {
    if (!value) return '';
    const d = new Date(value);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleString();
  };

  // Convert CRM records to CSV and trigger client-side download
  const handleDownloadCsv = () => {
    const headers: Array<keyof CrmRecord> = [
      'created_at',
      'name',
      'email',
      'country_code',
      'mobile_without_country_code',
      'company',
      'city',
      'state',
      'country',
      'lead_owner',
      'crm_status',
      'crm_note',
      'data_source',
      'possession_time',
      'description',
    ];

    const csvLines = [headers.join(',')];

    for (const record of imported) {
      const lineValues = headers.map((header) => {
        const val = record[header] ? String(record[header]) : '';
        // Escape quotes
        const escaped = val.replace(/"/g, '""');
        // Wrap in quotes if comma, newline or quotes exist
        if (escaped.includes(',') || escaped.includes('"') || escaped.includes('\n') || escaped.includes('\r') || escaped.includes('\\n')) {
          return `"${escaped}"`;
        }
        return escaped;
      });
      csvLines.push(lineValues.join(','));
    }

    const csvBlob = new Blob([csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const blobUrl = URL.createObjectURL(csvBlob);

    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = `${filename.replace(/\.csv$/i, '')}_mapped_crm_leads.csv`;
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="w-full max-w-6xl mx-auto animate-in fade-in duration-300">
      <div className="flex flex-col gap-6">

        {/* Results Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-full">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-100">Import Completed</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                File: <span className="text-slate-300 font-medium">{filename}</span>
              </p>
            </div>
          </div>
          <div className="flex gap-3 w-full sm:w-auto">
            <button
              onClick={onReset}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 border border-slate-800 hover:border-slate-700 bg-slate-950/40 text-slate-300 font-semibold rounded-xl text-sm transition-all"
            >
              <PlusCircle className="w-4 h-4" />
              Import Another
            </button>
            {imported.length > 0 && (
              <button
                onClick={handleDownloadCsv}
                className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-sm transition-all shadow-lg shadow-emerald-500/10 hover:shadow-emerald-500/20"
              >
                <Download className="w-4 h-4" />
                Download CSV
              </button>
            )}
          </div>
        </div>

        {/* Summary Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Mapped Rows</p>
              <h3 className="text-2xl font-bold text-slate-100 mt-1">{totalLeads}</h3>
            </div>
            <div className="text-slate-700 font-semibold text-3xl font-mono">01</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-emerald-500 uppercase tracking-wider">Imported to CRM</p>
              <h3 className="text-2xl font-bold text-emerald-400 mt-1">{totalImported}</h3>
            </div>
            <div className="text-emerald-950 font-semibold text-3xl font-mono">02</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-rose-500 uppercase tracking-wider">Skipped Rows</p>
              <h3 className="text-2xl font-bold text-rose-400 mt-1">{totalSkipped}</h3>
            </div>
            <div className="text-rose-950/80 font-semibold text-3xl font-mono">03</div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-850 gap-6">
          <button
            onClick={() => setActiveTab('imported')}
            className={`pb-3 text-sm font-semibold border-b-2 transition-all ${
              activeTab === 'imported'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-350'
            }`}
          >
            CRM Mapped Leads ({totalImported})
          </button>
          <button
            onClick={() => setActiveTab('skipped')}
            className={`pb-3 text-sm font-semibold border-b-2 transition-all ${
              activeTab === 'skipped'
                ? 'border-rose-500 text-rose-450'
                : 'border-transparent text-slate-400 hover:text-slate-350'
            }`}
          >
            Skipped Leads ({totalSkipped})
          </button>
        </div>

        {/* Tab Panel: Mapped CRM Leads */}
        {activeTab === 'imported' && (
          <div className="bg-slate-900 border border-slate-850 rounded-2xl overflow-hidden shadow-2xl">
            {imported.length === 0 ? (
              <div className="p-12 text-center text-slate-500">
                No leads were successfully imported from this file.
              </div>
            ) : (
              <div className="overflow-x-auto overflow-y-auto max-h-[500px]">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-950 text-slate-300 font-semibold uppercase tracking-wider border-b border-slate-800 sticky top-0 z-10">
                      <th className="px-4 py-3 min-w-[120px]">Created At</th>
                      <th className="px-4 py-3 min-w-[150px]">Name</th>
                      <th className="px-4 py-3 min-w-[180px]">Email</th>
                      <th className="px-4 py-3 min-w-[150px]">Phone</th>
                      <th className="px-4 py-3 min-w-[130px]">Status</th>
                      <th className="px-4 py-3 min-w-[120px]">Company</th>
                      <th className="px-4 py-3 min-w-[130px]">Data Source</th>
                      <th className="px-4 py-3 min-w-[200px]">Notes</th>
                      <th className="px-4 py-3 min-w-[150px]">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/40 text-slate-400">
                    {imported.map((record, index) => (
                      <tr key={index} className="hover:bg-slate-950/20 transition-colors duration-150">
                        <td className="px-4 py-3 font-mono text-slate-500 text-[11px]">
                          {formatDate(record.created_at)}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-200">{safe(record.name)}</td>
                        <td className="px-4 py-3 font-mono">{safe(record.email)}</td>
                        <td className="px-4 py-3 font-mono">
                          {record.country_code ? `${record.country_code} ` : ''}
                          {safe(record.mobile_without_country_code)}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 border text-[10px] rounded-full font-semibold ${getStatusBadge(record.crm_status)}`}>
                            {record.crm_status || 'EMPTY'}
                          </span>
                        </td>
                        <td className="px-4 py-3 truncate max-w-[150px]">{safe(record.company)}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 border text-[10px] rounded-full font-semibold ${getSourceBadge(record.data_source)}`}>
                            {record.data_source || 'EMPTY'}
                          </span>
                        </td>
                        <td className="px-4 py-3 max-w-[250px] truncate" title={safe(record.crm_note).replace(/\\n/g, '\n')}>
                          {safe(record.crm_note).replace(/\\n/g, ' ')}
                        </td>
                        <td className="px-4 py-3 max-w-[200px] truncate" title={safe(record.description).replace(/\\n/g, '\n')}>
                          {safe(record.description).replace(/\\n/g, ' ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab Panel: Skipped Leads */}
        {activeTab === 'skipped' && (
          <div className="flex flex-col gap-4">
            {skipped.length === 0 ? (
              <div className="bg-slate-900 border border-slate-850 rounded-2xl p-12 text-center text-slate-500">
                No rows were skipped during this import.
              </div>
            ) : (
              <div className="bg-slate-900 border border-slate-850 rounded-2xl overflow-hidden shadow-2xl">
                <div className="overflow-x-auto max-h-[500px]">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-950 text-slate-300 font-semibold uppercase border-b border-slate-800 sticky top-0 z-10">
                        <th className="px-4 py-3 text-center w-12 bg-slate-950">#</th>
                        <th className="px-4 py-3 min-w-[200px] text-rose-450">Skip Reason</th>
                        <th className="px-4 py-3 min-w-[300px]">Original Row Contents</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/40 text-slate-400">
                      {skipped.map((item, index) => (
                        <tr key={index} className="hover:bg-slate-950/20 transition-colors duration-150 align-top">
                          <td className="px-4 py-3 text-center font-mono text-slate-650 bg-slate-950/10">
                            {index + 1}
                          </td>
                          <td className="px-4 py-3 font-semibold text-rose-400">
                            <span className="inline-flex items-center gap-1.5 bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded text-[11px]">
                              {item.reason}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px] leading-relaxed max-w-[500px]">
                            <div className="bg-slate-950/80 border border-slate-850/80 rounded-lg p-2.5 max-h-[120px] overflow-y-auto">
                              {Object.entries(item).filter(([key]) => key !== 'reason').map(([key, val]) => (
                                <div key={key} className="flex gap-2 py-0.5">
                                  <span className="text-slate-500 font-semibold shrink-0">{key}:</span>
                                  <span className="text-slate-300 break-all">{String(val) || '""'}</span>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}