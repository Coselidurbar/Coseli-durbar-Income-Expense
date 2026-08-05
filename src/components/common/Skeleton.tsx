import React from 'react';

export const TableSkeleton: React.FC<{ rows?: number }> = ({ rows = 5 }) => {
  return (
    <div className="w-full bg-white rounded-2xl border border-stone-200 p-4 space-y-3 animate-pulse">
      <div className="h-10 bg-stone-100 rounded-xl w-full" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 py-2 border-b border-stone-100">
          <div className="h-6 bg-stone-100 rounded-lg w-1/4" />
          <div className="h-6 bg-stone-100 rounded-lg w-1/3" />
          <div className="h-6 bg-stone-100 rounded-lg w-1/6" />
          <div className="h-6 bg-stone-100 rounded-lg w-1/6 ml-auto" />
        </div>
      ))}
    </div>
  );
};

export const CardSkeleton: React.FC<{ count?: number }> = ({ count = 3 }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="p-5 bg-white rounded-2xl border border-stone-200 animate-pulse space-y-3">
          <div className="h-4 bg-stone-100 rounded-md w-1/2" />
          <div className="h-8 bg-stone-200 rounded-lg w-3/4" />
          <div className="h-3 bg-stone-100 rounded-md w-1/3" />
        </div>
      ))}
    </div>
  );
};
