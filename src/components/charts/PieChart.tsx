import React from 'react';
import { PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { ChartBarIcon } from '@heroicons/react/24/outline';

interface PieChartData {
  type: string;
  count: number;
  color: string;
}

interface PieChartProps {
  data: PieChartData[];
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
  emptyMessage?: string;
}

const PieChart: React.FC<PieChartProps> = ({
  data,
  title,
  icon: Icon,
  iconColor,
  emptyMessage = "No data found"
}) => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="text-xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
        <Icon className={`h-5 w-5 ${iconColor}`} />
        {title}
      </h3>
      {data.length > 0 ? (
        <ResponsiveContainer width="100%" height={300}>
          <RechartsPieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ type, percent }) => `${type} (${(percent * 100).toFixed(0)}%)`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="count"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip />
          </RechartsPieChart>
        </ResponsiveContainer>
      ) : (
        <div className="flex items-center justify-center h-[300px] text-gray-500">
          <div className="text-center">
            <ChartBarIcon className="h-12 w-12 mx-auto mb-2 text-gray-400" />
            <p>{emptyMessage}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default PieChart;