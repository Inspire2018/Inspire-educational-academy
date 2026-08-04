import React from 'react';
import { Search, ChevronDown, Download, Filter } from 'lucide-react';

interface Column<T> {
  header: string;
  accessor: keyof T | ((row: T) => React.ReactNode);
  className?: string;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  title?: string;
  onSearch?: (term: string) => void;
  isLoading?: boolean;
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  onPageChange?: (page: number) => void;
}

export function DataTable<T>({ data, columns, title, onSearch, isLoading, pagination, onPageChange }: DataTableProps<T>) {
  const currentPage = pagination?.page || 1;
  const totalPages = pagination?.totalPages || 1;
  const limit = pagination?.limit || data.length || 10;
  const total = pagination?.total ?? data.length;

  const startRecord = total === 0 ? 0 : (currentPage - 1) * limit + 1;
  const endRecord = Math.min(currentPage * limit, total);

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
      {/* Table Header / Toolbar */}
      <div className="p-4 sm:p-6 border-b border-gray-100 dark:border-gray-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {title && <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h3>}
        <div className="flex flex-1 sm:flex-none items-center gap-3">
          {onSearch && (
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search..."
                onChange={(e) => onSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
              />
            </div>
          )}
          <button className="p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors hidden sm:flex items-center gap-2">
            <Filter className="w-4 h-4" /> <span className="text-sm font-medium">Filter</span>
          </button>
          <button className="p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors flex items-center gap-2">
            <Download className="w-4 h-4" /> <span className="text-sm font-medium hidden sm:inline">Export</span>
          </button>
        </div>
      </div>

      {/* Mobile Card Box View (block md:hidden) — Sleek light border card box per item */}
      <div className="block md:hidden p-3 space-y-3">
        {isLoading ? (
          [...Array(3)].map((_, i) => (
            <div key={i} className="mobile-card-box animate-pulse space-y-3">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
            </div>
          ))
        ) : data.length === 0 ? (
          <div className="mobile-card-box p-8 text-center text-sm text-gray-500 dark:text-gray-400">
            No records found.
          </div>
        ) : (
          data.map((row, rowIdx) => {
            const firstCol = columns[0];
            const actionCol = columns.find(c => c.header.toLowerCase() === 'actions');
            const otherCols = columns.filter(c => c !== firstCol && c.header.toLowerCase() !== 'actions');

            return (
              <div key={rowIdx} className="mobile-card-box space-y-3">
                {/* Header / Primary Col */}
                <div className="pb-2 border-b border-gray-100 dark:border-gray-700/60">
                  {typeof firstCol.accessor === 'function' ? firstCol.accessor(row) : (row[firstCol.accessor] as React.ReactNode)}
                </div>

                {/* Other Columns Grid */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  {otherCols.map((col, cIdx) => (
                    <div key={cIdx} className="space-y-0.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 block">
                        {col.header}
                      </span>
                      <div className="text-gray-800 dark:text-gray-200 font-medium">
                        {typeof col.accessor === 'function' ? col.accessor(row) : (row[col.accessor] as React.ReactNode)}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Actions at bottom */}
                {actionCol && (
                  <div className="pt-2 border-t border-gray-100 dark:border-gray-700/60 flex justify-end items-center gap-2">
                    {typeof actionCol.accessor === 'function' ? actionCol.accessor(row) : (row[actionCol.accessor] as React.ReactNode)}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Table View (hidden md:block) */}
      <div className="hidden md:block overflow-x-auto custom-scrollbar">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50/50 dark:bg-gray-900/50 border-b border-gray-100 dark:border-gray-700">
              {columns.map((col, idx) => (
                <th key={idx} className={`px-6 py-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider ${col.className || ''}`}>
                  <div className="flex items-center gap-2 cursor-pointer hover:text-gray-700 dark:hover:text-gray-200 transition-colors">
                    {col.header}
                    <ChevronDown className="w-3 h-3 opacity-50" />
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
            {isLoading ? (
              [...Array(5)].map((_, i) => (
                <tr key={i} className="animate-pulse">
                  {columns.map((_, j) => (
                    <td key={j} className="px-6 py-4"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div></td>
                  ))}
                </tr>
              ))
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">
                  No records found.
                </td>
              </tr>
            ) : (
              data.map((row, rowIdx) => (
                <tr key={rowIdx} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/20 transition-colors group">
                  {columns.map((col, colIdx) => (
                    <td key={colIdx} className={`px-6 py-4 text-sm text-gray-700 dark:text-gray-300 ${col.className || ''}`}>
                      {typeof col.accessor === 'function' ? col.accessor(row) : (row[col.accessor] as React.ReactNode)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {!isLoading && (
        <div className="p-4 sm:p-6 border-t border-gray-100 dark:border-gray-700 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
            Showing <span className="font-medium text-gray-900 dark:text-white">{startRecord}</span> to <span className="font-medium text-gray-900 dark:text-white">{endRecord}</span> of <span className="font-medium text-gray-900 dark:text-white">{total}</span> results
          </span>
          <div className="flex items-center gap-1.5">
            <button
              disabled={currentPage <= 1}
              onClick={() => onPageChange?.(currentPage - 1)}
              className="px-3 py-1 border border-gray-200 dark:border-gray-700 rounded-md text-sm disabled:opacity-40 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-900 transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              Prev
            </button>

            {/* Page Number Pills */}
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => onPageChange?.(p)}
                className={`px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                  p === currentPage
                    ? 'bg-indigo-600 text-white font-extrabold shadow-sm'
                    : 'border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-900'
                }`}
              >
                {p}
              </button>
            ))}

            <button
              disabled={currentPage >= totalPages}
              onClick={() => onPageChange?.(currentPage + 1)}
              className="px-3 py-1 border border-gray-200 dark:border-gray-700 rounded-md text-sm disabled:opacity-40 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-900 transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
