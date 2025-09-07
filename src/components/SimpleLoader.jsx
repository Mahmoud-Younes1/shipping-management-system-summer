import React from 'react';

export default function SimpleLoader({ 
  text = 'Loading...', 
  className = '' 
}) {
  return (
    <div className={`flex items-center justify-center p-8 ${className}`}>
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
        <p className="text-gray-600 text-sm">{text}</p>
      </div>
    </div>
  );
}
