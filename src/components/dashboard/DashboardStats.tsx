import React from 'react';
import { Target, Zap, TrendingUp, ChartBarIcon } from '@heroicons/react/24/outline';

interface DashboardStatsProps {
  totalGoals: number;
  totalBmps: number;
  totalQuantData: number;
  overallScore: number;
}

const DashboardStats: React.FC<DashboardStatsProps> = ({
  totalGoals,
  totalBmps,
  totalQuantData,
  overallScore
}) => {
  const stats = [
    {
      label: 'Total Goals',
      value: totalGoals,
      icon: Target,
      color: 'text-blue-600',
      iconColor: 'text-blue-500'
    },
    {
      label: 'Total BMPs',
      value: totalBmps,
      icon: Zap,
      color: 'text-green-600',
      iconColor: 'text-green-500'
    },
    {
      label: 'Quantitative Data',
      value: totalQuantData,
      icon: TrendingUp,
      color: 'text-purple-600',
      iconColor: 'text-purple-500'
    },
    {
      label: 'Overall Quality',
      value: `${overallScore}%`,
      icon: ChartBarIcon,
      color: 'text-indigo-600',
      iconColor: 'text-indigo-500'
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
      {stats.map((stat, index) => (
        <div key={index} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">{stat.label}</p>
              <p className={`text-3xl font-bold ${stat.color}`}>{stat.value}</p>
            </div>
            <stat.icon className={`h-8 w-8 ${stat.iconColor}`} />
          </div>
        </div>
      ))}
    </div>
  );
};

export default DashboardStats;