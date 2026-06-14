'use client';

import { Minus, Plus } from 'lucide-react';

interface StepperInputProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  disabled?: boolean;
}

export function StepperInput({
  value,
  onChange,
  min = 0,
  max = Infinity,
  step = 1,
  label,
  disabled = false,
}: StepperInputProps) {
  const decrement = () => {
    if (value - step >= min) onChange(value - step);
  };

  const increment = () => {
    if (value + step <= max) onChange(value + step);
  };

  return (
    <div className="stepper">
      <button
        type="button"
        className="stepper-btn"
        onClick={decrement}
        disabled={disabled || value <= min}
      >
        <Minus size={14} />
      </button>
      <span className="stepper-value">{value}</span>
      <button
        type="button"
        className="stepper-btn"
        onClick={increment}
        disabled={disabled || value >= max}
      >
        <Plus size={14} />
      </button>
      {label && (
        <span className="text-sm ml-1" style={{ color: 'var(--text-muted)' }}>{label}</span>
      )}
    </div>
  );
}
