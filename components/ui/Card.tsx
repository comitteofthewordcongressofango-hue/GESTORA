import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  action?: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({ children, className = '', title, action }) => {
  return (
    <div className={`bg-white/80 backdrop-blur-xl rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-white/20 ${className}`}>
      {(title || action) && (
        <div className="px-8 py-6 flex justify-between items-center">
          {title && <h3 className="text-xl font-bold text-slate-800 tracking-tight">{title}</h3>}
          {action && <div>{action}</div>}
        </div>
      )}
      <div className="px-8 pb-8 pt-2">
        {children}
      </div>
    </div>
  );
};