import React from 'react';

const QuickStats = ({ icon: Icon, label, value, color, bgColor, trend }) => {
  return (
    <div className="card">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-600 text-sm font-medium mb-1">{label}</p>
          <p className="text-3xl font-bold text-gray-800">{value}</p>
          {trend !== undefined && (
            <p className="text-xs mt-2" style={{ color: trend > 0 ? '#16a34a' : '#dc2626' }}>
              {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}% from last month
            </p>
          )}
        </div>
        <div className="p-4 rounded-xl" style={{ backgroundColor: 'var(--color-primary)' }}>
          <Icon className="text-white" size={28} />
        </div>
      </div>
    </div>
  );
};

export default QuickStats;
