'use client';

import React, { useState, useRef } from 'react';
import { Upload, FileText, AlertTriangle } from 'lucide-react';

interface UploadStepProps {
  onFileSelected: (file: File) => void;
}

export default function UploadStep({ onFileSelected }: UploadStepProps) {
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    setError(null);

    // Validate type (must be CSV)
    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    if (fileExtension !== 'csv' && file.type !== 'text/csv') {
      setError('Invalid file format. Please upload a .csv file only.');
      setSelectedFile(null);
      return;
    }

    // Validate size (max 5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      setError('File size exceeds the 5MB limit. Please upload a smaller file.');
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
    onFileSelected(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const triggerPicker = () => {
    inputRef.current?.click();
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="border border-neutral-900 bg-neutral-950/20 rounded-xl p-6 sm:p-8 transition-colors">
        <h2 className="text-base font-bold uppercase tracking-wider">Upload Leads Dataset</h2>
        <p className="text-xs text-neutral-500 mt-1 mb-6 font-mono">
          Drop any customized CSV schema layout. The semantic parsing engine will automatically align indices across the unified grid.
        </p>

        {/* Monochromatic Drop Zone Box Container */}
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={triggerPicker}
          className={`relative border border-dashed rounded p-8 sm:p-12 flex flex-col items-center justify-center cursor-pointer transition-all ${
            dragActive
              ? 'border-white bg-neutral-900 text-white'
              : selectedFile
              ? 'border-neutral-700 bg-neutral-500/5'
              : 'border-neutral-800 hover:border-neutral-500 bg-transparent text-neutral-400 hover:text-white'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".csv"
            onChange={handleChange}
            className="hidden"
          />

          <div className="p-3 border border-neutral-800 bg-neutral-950 rounded mb-4">
            <Upload className="w-5 h-5 text-current" />
          </div>

          <p className="text-xs font-bold uppercase tracking-wider text-center mb-1 text-white">
            {selectedFile ? 'Payload File Selected' : 'Drag & Drop CSV Target'}
          </p>
          <p className="text-[11px] opacity-50 text-center font-mono">
            {selectedFile ? 'Click area to replace target allocation' : 'or click to browse local storage volumes'}
          </p>

          <div className="mt-6 text-[10px] opacity-40 border-t border-neutral-900 pt-3 w-full text-center font-mono uppercase tracking-widest">
            Constraint limits: .csv allocation bound • Max 5MB
          </div>
        </div>

        {/* High-Contrast Error Alert Bar */}
        {error && (
          <div className="mt-4 flex items-start gap-3 bg-neutral-950 border border-neutral-800 rounded p-4 text-xs font-mono text-red-500 animate-fadeIn">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold uppercase tracking-wider">Pipeline Exception: </span>
              {error}
            </div>
          </div>
        )}

        {/* Selected File Informational Detail Card */}
        {selectedFile && !error && (
          <div className="mt-4 border border-neutral-900 bg-neutral-950 rounded p-4 flex items-center justify-between animate-fadeIn">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="p-2 border border-neutral-800 rounded bg-neutral-900">
                <FileText className="w-4 h-4 text-white" />
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-bold truncate text-white">{selectedFile.name}</p>
                <p className="text-[10px] opacity-50 font-mono mt-0.5">{formatSize(selectedFile.size)}</p>
              </div>
            </div>
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 bg-white text-black rounded border border-transparent">
              Staged
            </div>
          </div>
        )}
      </div>
    </div>
  );
}