import React from 'react';
import { FlagIcon, BoltIcon, ArrowTrendingUpIcon, ChartBarIcon } from '@heroicons/react/24/outline';
import BarChart from '../charts/BarChart';
import PieChart from '../charts/PieChart';

interface DashboardData {
  goalsChartData: Array<{ category: string; count: number; color: string }>;
  bmpsChartData: Array<{ category: string; count: number; color: string }>;
  quantChartData: Array<{ type: string; count: number; color: string }>;
  confidenceData: Array<{ name: string; confidence: number; color: string }>;
}

interface DashboardChartsProps {
  dashboardData: DashboardData;
}

const DashboardCharts: React.FC<DashboardChartsProps> = ({ dashboardData }) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
      {/* Goals by Category Chart */}
      <BarChart
        data={dashboardData.goalsChartData}
        dataKey="count"
        title="Goals by Category"
        icon={FlagIcon}
        color="#3B82F6"
        iconColor="text-blue-500"
        xAxisKey="category"
      />

      {/* BMPs by Category Chart */}
      <BarChart
        data={dashboardData.bmpsChartData}
        dataKey="count"
        title="BMPs by Category"
        icon={BoltIcon}
        color="#10B981"
        iconColor="text-green-500"
        xAxisKey="category"
      />

      {/* Confidence Metrics Chart */}
      <BarChart
        data={dashboardData.confidenceData}
        dataKey="confidence"
        title="Confidence Metrics"
        icon={ArrowTrendingUpIcon}
        color="#8B5CF6"
        iconColor="text-purple-500"
        xAxisKey="name"
        yAxisFormatter={(value) => `${value}%`}
        tooltipFormatter={(value) => [`${value}%`, 'Confidence']}
      />

      {/* Quantitative Data Types Chart */}
      <PieChart
        data={dashboardData.quantChartData}
        title="Quantitative Data Types"
        icon={ChartBarIcon}
        iconColor="text-indigo-500"
        emptyMessage="No quantitative data found"
      />
    </div>
  );
};

export default DashboardCharts;