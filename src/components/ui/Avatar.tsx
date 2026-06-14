'use client';

import Image from 'next/image';
import { getInitials } from '@/lib/utils';
import { cn } from '@/lib/utils';

interface AvatarProps {
  src?: string | null;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const sizeMap = {
  xs: { container: 'w-7 h-7',  text: 'text-xs',  fontSize: 11 },
  sm: { container: 'w-9 h-9',  text: 'text-xs',  fontSize: 13 },
  md: { container: 'w-11 h-11', text: 'text-sm', fontSize: 15 },
  lg: { container: 'w-14 h-14', text: 'text-base', fontSize: 18 },
  xl: { container: 'w-20 h-20', text: 'text-xl',  fontSize: 26 },
};

// Dark-theme gradient palette (name-deterministic)
const gradients: [string, string][] = [
  ['#22c55e', '#16a34a'],
  ['#6366f1', '#4f46e5'],
  ['#f59e0b', '#d97706'],
  ['#ec4899', '#db2777'],
  ['#14b8a6', '#0d9488'],
  ['#8b5cf6', '#7c3aed'],
  ['#f97316', '#ea580c'],
  ['#06b6d4', '#0891b2'],
];

function getGradient(name: string): [string, string] {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return gradients[Math.abs(hash) % gradients.length];
}

export function Avatar({ src, name, size = 'md', className }: AvatarProps) {
  const { container, text } = sizeMap[size];
  const initials = getInitials(name);
  const [from, to] = getGradient(name);

  if (src) {
    return (
      <div className={cn('relative rounded-full overflow-hidden flex-shrink-0', container, className)}>
        <Image src={src} alt={name} fill className="object-cover" sizes="80px" />
      </div>
    );
  }

  return (
    <div
      className={cn('rounded-full flex items-center justify-center font-bold flex-shrink-0 select-none', container, text, className)}
      style={{
        background: `linear-gradient(135deg, ${from}, ${to})`,
        boxShadow: `0 2px 10px ${from}40`,
        color: 'white',
      }}
    >
      {initials}
    </div>
  );
}

export function AvatarStack({
  users,
  maxVisible = 3,
  size = 'sm',
}: {
  users: { name: string; avatar?: string | null }[];
  maxVisible?: number;
  size?: 'xs' | 'sm' | 'md';
}) {
  const visible = users.slice(0, maxVisible);
  const extra = users.length - maxVisible;

  return (
    <div className="flex items-center -space-x-2">
      {visible.map((user, index) => (
        <div key={index} className="rounded-full flex-shrink-0"
          style={{ outline: '2px solid var(--surface)', outlineOffset: 0 }}>
          <Avatar src={user.avatar} name={user.name} size={size} />
        </div>
      ))}
      {extra > 0 && (
        <div
          className={cn(
            'rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0',
            sizeMap[size].container
          )}
          style={{
            background: 'rgba(255,255,255,0.1)',
            border: '1px solid rgba(255,255,255,0.2)',
            color: 'var(--text-secondary)',
            outline: '2px solid var(--surface)',
          }}
        >
          +{extra}
        </div>
      )}
    </div>
  );
}
