import React, { useState, useRef, useEffect } from 'react';
import { Menu, LogOut, Settings, ChevronDown } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Link } from 'react-router-dom';

interface HeaderProps {
  onMenuClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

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
    <header className="h-16 bg-white border-b border-slate-100 flex items-center justify-between px-4 sm:px-6 z-30 sticky top-0 shrink-0">
      <div className="flex items-center flex-1 gap-4">
        <button
          onClick={onMenuClick}
          className="p-2 -ml-1 text-slate-400 hover:text-slate-600 lg:hidden rounded-lg hover:bg-slate-50 transition-colors"
        >
          <Menu size={20} />
        </button>

        <img src="/logo/logo.jpeg" alt="Inspire Educational Academy" className="hidden h-9 w-9 rounded-lg object-cover sm:block" />
      </div>

      <div className="flex items-center gap-2">
        {/* Profile Click Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center gap-2.5 pl-1 pr-3 py-1.5 rounded-xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-200"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white font-bold text-sm shadow-sm">
              {avatarInitial}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-slate-700 truncate max-w-[120px]">{displayName}</p>
              <p className="text-[10px] text-slate-400 capitalize">{user?.role?.toLowerCase().replace(/_/g, ' ')}</p>
            </div>
            <ChevronDown size={14} className={`text-slate-400 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Clickable Dropdown Menu */}
          {isDropdownOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-2xl shadow-slate-200/80 border border-slate-100 p-1.5 animate-slide-in z-50">
              <div className="p-3 border-b border-slate-100">
                <p className="text-sm font-bold text-slate-800 truncate">{displayName}</p>
                <p className="text-xs text-slate-400 mt-0.5 capitalize">{user?.role?.toLowerCase().replace(/_/g, ' ')}</p>
              </div>
              <div className="p-1 space-y-0.5 mt-1">
                <Link
                  to="/settings"
                  onClick={() => setIsDropdownOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 rounded-xl transition-colors font-medium"
                >
                  <Settings size={16} className="text-slate-400" /> Account Settings
                </Link>
                <button
                  onClick={() => {
                    setIsDropdownOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-xl transition-colors font-bold mt-0.5"
                >
                  <LogOut size={16} className="text-red-500" /> Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
