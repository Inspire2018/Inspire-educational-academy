import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { NAVIGATION_CONFIG, NavItem, NavGroup } from '../../config/navigation';
import { X } from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, setIsOpen }) => {
  const { user } = useAuth();

  const studentProf = (user as any)?.studentProfile;
  const teacherProf = (user as any)?.teacherProfile;
  const parentProf = (user as any)?.parentProfile;

  const displayName = studentProf
    ? `${studentProf.firstName} ${studentProf.lastName}`
    : teacherProf
    ? `${teacherProf.firstName} ${teacherProf.lastName}`
    : parentProf
    ? (parentProf.fatherName || parentProf.motherName || parentProf.guardianName || `Parent of ${parentProf.students?.[0]?.firstName || ''}`.trim())
    : user?.username || 'User';

  const avatarInitial = displayName[0]?.toUpperCase() || 'U';

  const hasAccess = (item: NavItem) => {
    if (!user) return false;
    if (item.role && item.role.includes(user.role)) return true;
    if (item.permission && (user as any).permissions?.includes(item.permission)) return true;
    if (!item.permission && !item.role) return true;
    return false;
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50 w-64 flex flex-col
          bg-white border-r border-slate-100 shadow-xl shadow-slate-100/50
          transform transition-transform duration-300 ease-in-out
          lg:translate-x-0 lg:static lg:shadow-none
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        {/* Brand header */}
        <div className="flex items-center justify-between h-16 px-5 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2.5">
            <img src="/logo/logo.jpeg" alt="Inspire Educational Academy" className="h-9 w-9 rounded-lg object-cover shadow-sm" />
            <div>
              <span className="font-bold text-slate-800 text-base tracking-tight">Inspire Educational Academy</span>
            </div>
          </div>
          <button onClick={() => setIsOpen(false)} className="lg:hidden p-1.5 rounded-lg hover:bg-slate-100 text-slate-400">
            <X size={16} />
          </button>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto py-4 px-3 custom-scrollbar space-y-1">
          {NAVIGATION_CONFIG.map((group: NavGroup, index: number) => {
            const visibleItems = group.items.filter(hasAccess);
            if (visibleItems.length === 0) return null;

            return (
              <div key={index} className="mb-1">
                <p className="px-3 pt-3 pb-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  {group.groupName}
                </p>
                {visibleItems.map((item: NavItem, itemIdx: number) => {
                  const Icon = item.icon;
                  const itemLabel = (user?.role === 'STUDENT' || user?.role === 'PARENT') && item.path === '/academics/marks-entry' ? 'Marks' : (user?.role === 'STUDENT' || user?.role === 'PARENT') && item.path === '/academics/report-card' ? 'Report Card' : item.label;

                  return (
                    <NavLink
                      key={itemIdx}
                      to={item.path}
                      onClick={() => setIsOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 ${
                          isActive
                            ? 'bg-indigo-50 text-indigo-600'
                            : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                            isActive
                              ? 'bg-indigo-100 text-indigo-600'
                              : 'bg-transparent text-slate-400 group-hover:bg-slate-100'
                          }`}>
                            <Icon size={16} />
                          </div>
                          <span>{itemLabel}</span>
                          {isActive && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-indigo-500" />}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Footer user badge */}
        <div className="p-3 border-t border-slate-100 shrink-0">
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-50">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white font-bold text-sm">
              {avatarInitial}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-slate-700 truncate">{displayName}</p>
              <p className="text-[10px] text-slate-400 capitalize">{user?.role?.toLowerCase().replace(/_/g, ' ')}</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
