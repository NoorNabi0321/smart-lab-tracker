import type { ButtonHTMLAttributes } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'primary' | 'secondary' | 'ghost';
}

export function Button({
  loading,
  size = 'md',
  variant = 'primary',
  className = '',
  children,
  ...props
}: ButtonProps) {
  const sizes = {
    sm: 'px-2 py-1 text-sm',
    md: 'px-4 py-2',
    lg: 'px-6 py-3',
  };

  const variants = {
    primary: 'bg-blue-600 text-white',
    secondary: 'bg-gray-200 text-gray-800',
    ghost: 'bg-transparent hover:bg-gray-100',
  };

  return (
  <button
    {...props}
    disabled={loading || props.disabled}
    className={`${sizes[size]} ${variants[variant]} rounded-lg ${className}`}
  >
    {loading ? 'Loading...' : children}
  </button>
);
}