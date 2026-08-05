import React from 'react';

interface KPICardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  variant?: 'default' | 'success' | 'danger' | 'warning' | 'orange';
  onClick?: () => void;
}

export const KPICard: React.FC<KPICardProps> = ({
  title,
  value,
  subtitle,
  icon,
  variant = 'default',
  onClick,
}) => {
  const variantStyles = {
    default: 'bg-white text-stone-900 border-stone-200',
    orange: 'bg-orange-500 text-white border-orange-600 shadow-orange-500/10',
    success: 'bg-emerald-50 text-emerald-950 border-emerald-200',
    danger: 'bg-rose-50 text-rose-950 border-rose-200',
    warning: 'bg-amber-50 text-amber-950 border-amber-200',
  }[variant];

  const isOrange = variant === 'orange';

  return (
    <div
      onClick={onClick}
      className={`relative p-5 rounded-2xl border shadow-xs transition-all duration-200 ${variantStyles} ${
        onClick ? 'cursor-pointer hover:shadow-md hover:-translate-y-0.5 active:scale-[0.99]' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className={`text-xs font-medium uppercase tracking-wider ${isOrange ? 'text-orange-100' : 'text-stone-500'}`}>
            {title}
          </p>
          <div className={`text-2xl md:text-3xl font-extrabold tracking-tight ${isOrange ? 'text-white' : 'text-stone-900'}`}>
            {value}
          </div>
          {subtitle && (
            <p className={`text-xs ${isOrange ? 'text-orange-100' : 'text-stone-500'}`}>
              {subtitle}
            </p>
          )}
        </div>
        {icon && (
          <div
            className={`p-3 rounded-xl shrink-0 ${
              isOrange 
                ? 'bg-orange-600/60 text-white' 
                : 'bg-stone-100 text-stone-700'
            }`}
          >
            {icon}
          </div>
        )}
      </div>
    </div>
  );
};
