import React, { createContext, useContext, useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../services/apiClient';

interface AcademicYearContextType {
  academicYears: any[];
  selectedAcademicYearId: string;
  selectedAcademicYear: any | null;
  activeAcademicYear: any | null;
  setSelectedAcademicYearId: (id: string) => void;
  isLoading: boolean;
}

const AcademicYearContext = createContext<AcademicYearContextType | undefined>(undefined);

export const AcademicYearProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [selectedAcademicYearId, setSelectedAcademicYearId] = useState<string>(() => {
    return localStorage.getItem('global_selected_academic_year_id') || '';
  });

  const { data: academicYears = [], isLoading } = useQuery({
    queryKey: ['global-academic-years'],
    queryFn: async () => {
      const { data } = await apiClient.get('/calendar/academic-years');
      return data.data || [];
    }
  });

  const activeAcademicYear = academicYears.find((ay: any) => ay.isActive) || academicYears[0] || null;
  const selectedAcademicYear = academicYears.find((ay: any) => ay.id === selectedAcademicYearId) || activeAcademicYear;

  useEffect(() => {
    if (activeAcademicYear && !selectedAcademicYearId) {
      setSelectedAcademicYearId(activeAcademicYear.id);
      localStorage.setItem('global_selected_academic_year_id', activeAcademicYear.id);
    }
  }, [activeAcademicYear, selectedAcademicYearId]);

  const handleSetSelectedYearId = (id: string) => {
    setSelectedAcademicYearId(id);
    localStorage.setItem('global_selected_academic_year_id', id);
  };

  return (
    <AcademicYearContext.Provider
      value={{
        academicYears,
        selectedAcademicYearId: selectedAcademicYear?.id || selectedAcademicYearId,
        selectedAcademicYear,
        activeAcademicYear,
        setSelectedAcademicYearId: handleSetSelectedYearId,
        isLoading,
      }}
    >
      {children}
    </AcademicYearContext.Provider>
  );
};

export const useAcademicYearContext = () => {
  const context = useContext(AcademicYearContext);
  if (!context) {
    throw new Error('useAcademicYearContext must be used within an AcademicYearProvider');
  }
  return context;
};
