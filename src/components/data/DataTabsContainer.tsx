'use client';

import { useState } from 'react';
import { FlagIcon, BoltIcon, ClipboardDocumentListIcon, EyeIcon, MegaphoneIcon, MapIcon, ChartBarIcon } from '@heroicons/react/24/outline';
import { ExtractionAPIResponse } from '../../types';
import TabNavigation, { Tab } from '../ui/TabNavigation';
import GoalsTab from './GoalsTab';
import BMPsTab from './BMPsTab';
import ImplementationTab from './ImplementationTab';
import MonitoringTab from './MonitoringTab';
import OutreachTab from './OutreachTab';
import GeographicTab from './GeographicTab';
import QuantitativeTab from './QuantitativeTab';

interface DataTabsContainerProps {
  results: ExtractionAPIResponse;
}

export default function DataTabsContainer({ results }: DataTabsContainerProps) {
  const [activeTab, setActiveTab] = useState('goals');

  if (!results.success || !results.data) {
    return null;
  }

  const { aiExtraction } = results.data;

  const tabs: Tab[] = [
    {
      id: 'goals',
      label: 'Goals',
      icon: FlagIcon,
      count: aiExtraction.goals?.length || 0
    },
    {
      id: 'bmps',
      label: 'BMPs',
      icon: BoltIcon,
      count: aiExtraction.bmps?.length || 0
    },
    {
      id: 'implementation',
      label: 'Implementation',
      icon: ClipboardDocumentListIcon,
      count: aiExtraction.implementation?.length || 0
    },
    {
      id: 'monitoring',
      label: 'Monitoring',
      icon: EyeIcon,
      count: aiExtraction.monitoring?.length || 0
    },
    {
      id: 'outreach',
      label: 'Outreach',
      icon: MegaphoneIcon,
      count: aiExtraction.outreach?.length || 0
    },
    {
      id: 'geographic',
      label: 'Geographic',
      icon: MapIcon,
      count: aiExtraction.geographicAreas?.length || 0
    },
    {
      id: 'quantitative',
      label: 'Data',
      icon: ChartBarIcon,
      count: aiExtraction.quantitativeData?.length || 0
    }
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'goals':
        return <GoalsTab goals={aiExtraction.goals || []} />;
      case 'bmps':
        return <BMPsTab bmps={aiExtraction.bmps || []} />;
      case 'implementation':
        return <ImplementationTab activities={aiExtraction.implementation || []} />;
      case 'monitoring':
        return <MonitoringTab metrics={aiExtraction.monitoring || []} />;
      case 'outreach':
        return <OutreachTab activities={aiExtraction.outreach || []} />;
      case 'geographic':
        return <GeographicTab areas={aiExtraction.geographicAreas || []} />;
      case 'quantitative':
        return <QuantitativeTab data={aiExtraction.quantitativeData || []} />;
      default:
        return <GoalsTab goals={aiExtraction.goals || []} />;
    }
  };

  return (
    <div className="mt-8">
      <TabNavigation
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      >
        {renderTabContent()}
      </TabNavigation>
    </div>
  );
}