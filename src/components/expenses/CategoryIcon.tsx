'use client';

import { EXPENSE_CATEGORIES, type ExpenseCategory } from '@/types';

interface CategoryIconProps {
  category: ExpenseCategory | string;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

const sizeMap = {
  sm: { wrapper: 'w-9 h-9 text-lg',  text: 'text-xs' },
  md: { wrapper: 'w-11 h-11 text-xl', text: 'text-xs' },
  lg: { wrapper: 'w-14 h-14 text-3xl', text: 'text-sm' },
};

// Dark-mode category backgrounds (glass-style)
const bgColors: Record<string, { bg: string; shadow: string }> = {
  eggs:        { bg: 'rgba(234,179,8,0.12)',   shadow: 'rgba(234,179,8,0.2)'   },
  chicken:     { bg: 'rgba(249,115,22,0.12)',   shadow: 'rgba(249,115,22,0.2)'  },
  vegetables:  { bg: 'rgba(34,197,94,0.12)',    shadow: 'rgba(34,197,94,0.2)'   },
  milk:        { bg: 'rgba(99,102,241,0.12)',   shadow: 'rgba(99,102,241,0.2)'  },
  fruits:      { bg: 'rgba(236,72,153,0.12)',   shadow: 'rgba(236,72,153,0.2)'  },
  rice:        { bg: 'rgba(245,158,11,0.12)',   shadow: 'rgba(245,158,11,0.2)'  },
  groceries:   { bg: 'rgba(20,184,166,0.12)',   shadow: 'rgba(20,184,166,0.2)'  },
  electricity: { bg: 'rgba(250,204,21,0.12)',   shadow: 'rgba(250,204,21,0.2)'  },
  rent:        { bg: 'rgba(139,92,246,0.12)',   shadow: 'rgba(139,92,246,0.2)'  },
  wifi:        { bg: 'rgba(6,182,212,0.12)',    shadow: 'rgba(6,182,212,0.2)'   },
  gas:         { bg: 'rgba(239,68,68,0.12)',    shadow: 'rgba(239,68,68,0.2)'   },
  other:       { bg: 'rgba(255,255,255,0.07)',  shadow: 'rgba(255,255,255,0.1)' },
};

export function CategoryIcon({ category, size = 'md', showLabel = false }: CategoryIconProps) {
  const cat = EXPENSE_CATEGORIES.find(c => c.value === category);
  const emoji = cat?.emoji || '📦';
  const label = cat?.label || 'Other';
  const style = bgColors[category] || bgColors.other;
  const { wrapper, text } = sizeMap[size];

  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className={`${wrapper} rounded-xl flex items-center justify-center flex-shrink-0`}
        style={{
          background: style.bg,
          border: `1px solid ${style.shadow}`,
          boxShadow: `0 2px 8px ${style.shadow}`,
        }}
      >
        <span>{emoji}</span>
      </div>
      {showLabel && (
        <span className={`${text} font-medium`} style={{ color: 'var(--text-muted)' }}>
          {label}
        </span>
      )}
    </div>
  );
}
