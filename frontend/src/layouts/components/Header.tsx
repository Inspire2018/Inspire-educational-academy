import React, { useState, useRef, useEffect } from 'react';
import { Menu, LogOut, Settings, ChevronDown, CalendarCheck, Lock, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Link } from 'react-router-dom';
import { useAcademicYearContext } from '../../contexts/AcademicYearContext';

interface HeaderProps {
  onMenuClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const {
    academicYears,
    selectedAcademicYearId,
    selectedAcademicYear,
    activeAcademicYear,
    setSelectedAcademicYearId,
  } = useAcademicYearContext();

  const studentProf = (user as any)?.studentProfile;
  const teacherProf = (user as any)?.teacherProfile;
  const parentProf = (user as any)?.parentProfile;
  const parentName = parentProf?.fatherName || parentProf?.motherName || parentProf?.guardianName;

  const displayName = studentProf
    ? `${studentProf.firstName} ${studentProf.lastName}`
    : teacherProf
    ? `${teacherProf.firstName} ${teacherProf.lastName}`
    : parentName
    ? parentName
    : user?.username || 'User';

  const avatarInitial = displayName[0]?.toUpperCase() || 'P';

  const isSelectedActive = selectedAcademicYear?.isActive || selectedAcademicYearId === activeAcademicYear?.id;

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between px-2.5 sm:px-6 z-30 sticky top-0 shrink-0 font-sans gap-1.5 sm:gap-4">
      <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
        <button
          onClick={onMenuClick}
          className="p-1.5 text-slate-500 hover:text-slate-700 dark:text-slate-400 lg:hidden rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          aria-label="Toggle navigation menu"
        >
          <Menu size={20} />
        </button>

        {/* Small Academy Logo (Navigates to Home/Dashboard) */}
        <Link to="/" className="flex items-center gap-2 shrink-0 hover:opacity-90 transition-opacity cursor-pointer">
          <img
            src="/logo/logo.jpeg"
            alt="Inspire Educational Academy"
            className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg object-cover shadow-xs border border-slate-200/60 dark:border-slate-700 shrink-0"
          />
          <div className="hidden md:block">
            <p className="text-xs font-black text-slate-900 dark:text-white tracking-tight">INSPIRE EDUCATIONAL ACADEMY</p>
            <p className="text-[10px] text-indigo-600 font-bold uppercase tracking-wider">Campus Management ERP</p>
          </div>
        </Link>

        {/* Global Academic Year Context Selector */}
        <div className="flex items-center gap-1.5 sm:gap-2 bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 px-2 sm:px-2.5 py-1 rounded-xl text-[10px] sm:text-xs font-bold text-indigo-700 dark:text-indigo-300 min-w-0 shrink">
          <CalendarCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0 hidden xs:inline" />
          <span className="hidden lg:inline text-[11px] font-extrabold uppercase text-slate-500 shrink-0">Academic Year:</span>
          
          <select
            value={selectedAcademicYearId}
            onChange={(e) => setSelectedAcademicYearId(e.target.value)}
            className="bg-transparent font-black font-mono text-indigo-900 dark:text-indigo-200 border-0 outline-none cursor-pointer text-[11px] sm:text-xs truncate max-w-[110px] xs:max-w-none"
          >
            {academicYears.map((ay: any) => (
              <option key={ay.id} value={ay.id} className="text-slate-900 dark:text-white font-mono">
                {ay.name} {ay.isActive ? '(Active)' : '(Historical)'}
              </option>
            ))}
          </select>

          {isSelectedActive ? (
            <span className="bg-emerald-500 text-white text-[9px] px-1.5 py-0.2 rounded-full font-black uppercase tracking-wider shrink-0 flex items-center gap-0.5">
              <CheckCircle2 className="w-2.5 h-2.5 inline" /> <span className="hidden xs:inline">Active</span>
            </span>
          ) : (
            <span className="bg-amber-500 text-white text-[9px] px-1.5 py-0.2 rounded-full font-black uppercase tracking-wider shrink-0 flex items-center gap-0.5">
              <Lock className="w-2.5 h-2.5 inline" /> <span className="hidden xs:inline">Read Only</span>
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {/* Profile Click Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center gap-2 pl-1 pr-2 sm:pr-3 py-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
          >
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-xs sm:text-sm shadow-xs shrink-0">
              {avatarInitial}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[120px]">{displayName}</p>
              <p className="text-[10px] text-indigo-600 font-bold capitalize">{user?.role?.toLowerCase().replace(/_/g, ' ')}</p>
            </div>
            <ChevronDown size={14} className={`text-slate-400 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Clickable Dropdown Menu */}
          {isDropdownOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl shadow-slate-200/80 dark:shadow-none border border-slate-100 dark:border-slate-700 p-1.5 animate-slide-in z-50">
              <div className="p-3 border-b border-slate-100 dark:border-slate-700">
                <p className="text-sm font-bold text-slate-800 dark:text-white truncate">{displayName}</p>
                <p className="text-xs text-indigo-600 dark:text-indigo-400 font-bold mt-0.5 capitalize">{user?.role?.toLowerCase().replace(/_/g, ' ')}</p>
              </div>
              <div className="p-1 space-y-0.5 mt-1">
                <Link
                  to="/settings"
                  onClick={() => setIsDropdownOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl transition-colors font-medium"
                >
                  <Settings size={15} className="text-slate-400" /> Account Settings
                </Link>
                <button
                  onClick={() => {
                    setIsDropdownOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition-colors font-bold mt-0.5 cursor-pointer"
                >
                  <LogOut size={15} className="text-red-500" /> Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
