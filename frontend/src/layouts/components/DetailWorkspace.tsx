import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface TabDefinition {
  id: string;
  label: string;
}

interface DetailWorkspaceProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  onBack?: () => void;
  backPath?: string;
  
  summaryCard: React.ReactNode;
  
  tabs: TabDefinition[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  
  children: React.ReactNode;
}

export const DetailWorkspace: React.FC<DetailWorkspaceProps> = ({
  title,
  subtitle,
  actions,
  onBack,
  backPath,
  summaryCard,
  tabs,
  activeTab,
  onTabChange,
  children
}) => {
  const navigate = useNavigate();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (backPath) {
      navigate(backPath);
    } else {
      navigate(-1);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button 
            onClick={handleBack}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-100 dark:border-gray-700/50"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-3">
              {title}
            </div>
            {subtitle && (
              <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                {subtitle}
              </div>
            )}
          </div>
        </div>
        
        {actions && (
          <div className="flex items-center gap-3">
            {actions}
          </div>
        )}
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left Column: Summary Card */}
        <div className="w-full lg:w-1/3 shrink-0 space-y-6">
          {summaryCard}
        </div>

        {/* Right Column: Tabbed Content */}
        <div className="flex-1">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700/50 overflow-hidden flex flex-col h-full min-h-[500px]">
            {/* Tabs Header */}
            <div className="flex overflow-x-auto border-b border-gray-100 dark:border-gray-700 scrollbar-hide">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => onTabChange(tab.id)}
                  className={`px-6 py-4 text-sm font-medium whitespace-nowrap transition-colors border-b-2 ${
                    activeTab === tab.id
                      ? 'border-primary text-primary bg-primary/5'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-800/50'
                  }`}
                  style={activeTab === tab.id ? { borderColor: 'var(--primary)', color: 'var(--primary)' } : {}}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab Content Area */}
            <div className="p-6 flex-1 bg-gray-50/50 dark:bg-gray-800/50">
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
