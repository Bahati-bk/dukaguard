'use client';

import { useState } from 'react';
import { Download, FileJson, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface ExportButtonProps {
  data: Record<string, any>[];
  filename: string;
  columns: { key: string; label: string }[];
  className?: string;
}

export function ExportCsvButton({ data, filename, columns, className = '' }: ExportButtonProps) {
  const [exported, setExported] = useState(false);

  const exportCSV = () => {
    if (data.length === 0) return;
    const headers = columns.map(c => c.label).join(',');
    const rows = data.map(row =>
      columns.map(c => {
        const val = String(row[c.key] ?? '').replace(/"/g, '""');
        return `"${val}"`;
      }).join(',')
    ).join('\n');
    const csv = headers + '\n' + rows;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    flashFeedback();
  };

  const exportJSON = () => {
    if (data.length === 0) return;
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flashFeedback();
  };

  const flashFeedback = () => {
    setExported(true);
    setTimeout(() => setExported(false), 1500);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={data.length === 0}
          className={`gap-1.5 text-xs transition-colors ${exported ? 'border-emerald-400 text-emerald-600 dark:border-emerald-600 dark:text-emerald-400' : ''} ${className}`}
        >
          <Download className={`h-3.5 w-3.5 transition-transform ${exported ? 'text-emerald-500' : ''}`} />
          <span className="hidden sm:inline">Export</span>
          <ChevronDown className="h-3 w-3 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-36">
        <DropdownMenuItem onClick={exportCSV} className="gap-2 text-xs">
          <Download className="h-3.5 w-3.5" />
          CSV Format
        </DropdownMenuItem>
        <DropdownMenuItem onClick={exportJSON} className="gap-2 text-xs">
          <FileJson className="h-3.5 w-3.5" />
          JSON Format
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
