import React from 'react';

export default function SimpleCard({ 
  children, 
  className = '', 
  onClick,
  variant = 'default',
  ...props 
}) {
  const baseClasses = {
    default: 'bg-white border border-gray-200 rounded-lg shadow-sm',
    elevated: 'bg-white border border-gray-200 rounded-lg shadow-md',
    outlined: 'bg-white border-2 border-gray-300 rounded-lg'
  };

  return (
    <div
      className={`
        ${baseClasses[variant]} 
        ${className}
        ${onClick ? 'cursor-pointer hover:shadow-md transition-shadow duration-200' : ''}
      `}
      onClick={onClick}
      {...props}
    >
      {children}
    </div>
  );
}
