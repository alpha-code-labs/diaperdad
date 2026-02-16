'use client';

import React from 'react';

interface Tab {
  label: string;
  value: string;
}

interface TabsProps {
  tabs: Tab[];
  activeTab: string;
  onChange: (value: string) => void;
}

export default function Tabs({ tabs, activeTab, onChange }: TabsProps) {
  return (
    <div className="bg-warm-100 dark:bg-night-900 rounded-xl p-1 inline-flex gap-1" role="tablist" aria-label="Tabs">
      {tabs.map((tab) => {
        const isActive = tab.value === activeTab;

        return (
          <button
            key={tab.value}
            role="tab"
            aria-selected={isActive}
            aria-controls={`tabpanel-${tab.value}`}
            onClick={() => onChange(tab.value)}
            className={`
              px-4 py-2 text-sm font-medium rounded-lg
              transition-all duration-150
              focus:outline-none focus:ring-2 focus:ring-dad-200 dark:focus:ring-violet-500/30 focus:ring-inset
              ${
                isActive
                  ? 'bg-white dark:bg-night-800 text-dad-700 dark:text-violet-300 shadow-sm'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-warm-50 dark:hover:bg-night-700'
              }
            `.trim()}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
