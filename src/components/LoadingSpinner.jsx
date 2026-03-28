import React from 'react';

const LoadingSpinner = () => {
  return (
    <div className="flex items-center justify-center py-6">
      <div className="relative">
        <div className="w-16 h-16 border-4 border-indigo-200 rounded-full" />
        <div className="w-8 h-8 border-4 border-blue-200 rounded-full animate-spin border-t-blue-600 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
      </div>
    </div>
  );
};

export default LoadingSpinner;
