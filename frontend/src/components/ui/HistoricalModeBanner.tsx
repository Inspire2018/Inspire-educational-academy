import React from 'react';
import { useAcademicYearContext } from '../../contexts/AcademicYearContext';
import { Lock, History, AlertCircle } from 'lucide-react';

export const HistoricalModeBanner: React.FC = () => {
  const { selectedAcademicYear, activeAcademicYear, selectedAcademicYearId } = useAcademicYearContext();

  const isHistorical = selectedAcademicYear && !selectedAcademicYear.isActive && selectedAcademicYearId !== activeAcademicYear?.id;

  if (!isHistorical) return null;

  return (
    <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white px-4 py-2.5 shadow-md flex items-center justify-between text-xs font-bold font-sans animate-fade-in shrink-0">
      <div className="flex items-center gap-2 max-w-4xl mx-auto">
        <div className="p-1 bg-white/20 rounded-lg shrink-0">
          <History className="w-4 h-4 text-white" />
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="font-black uppercase tracking-wider bg-black/20 px-2 py-0.5 rounded text-[10px]">
            📚 HISTORICAL MODE
          </span>
          <span>Viewing Academic Year Session:</span>
          <span className="font-extrabold font-mono underline decoration-amber-200">{selectedAcademicYear?.name}</span>
          <span className="bg-amber-900/60 px-2 py-0.5 rounded-full text-[10px] flex items-center gap-1 font-mono">
            <Lock className="w-3 h-3 text-amber-200 inline" /> READ ONLY
          </span>
        </div>
      </div>
      <p className="hidden md:block text-[11px] font-medium opacity-90 text-right">
        Editing disabled. Viewing, Printing, & Excel Export available.
      </p>
    </div>
  );
};
