import React from 'react';
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext';
import { AppShell } from './components/layout/AppShell';
import { ToastHost } from './components/shared/ToastHost';
import { DashboardView } from './components/tools/DashboardView';
import { ColorStudio } from './components/tools/ColorStudio';
import { ButtonDesigner } from './components/tools/ButtonDesigner';
import { TypographyToolkit } from './components/tools/TypographyToolkit';
import { ComponentLibrary } from './components/tools/ComponentLibrary';
import { LayoutSpacingStudio } from './components/tools/LayoutSpacingStudio';
import { EffectsStudio } from './components/tools/EffectsStudio';
import { IconStudio } from './components/tools/IconStudio';
import { CodePlayground } from './components/tools/CodePlayground';
import { DesignSystemManager } from './components/tools/DesignSystemManager';
import { DesignerUtilities } from './components/tools/DesignerUtilities';

const ActiveWorkspaceView: React.FC = () => {
  const { activeTool } = useWorkspace();

  switch (activeTool) {
    case 'dashboard':
      return <DashboardView />;
    case 'colors':
      return <ColorStudio />;
    case 'buttons':
      return <ButtonDesigner />;
    case 'typography':
      return <TypographyToolkit />;
    case 'components':
      return <ComponentLibrary />;
    case 'layout':
      return <LayoutSpacingStudio />;
    case 'effects':
      return <EffectsStudio />;
    case 'icons':
      return <IconStudio />;
    case 'playground':
      return <CodePlayground />;
    case 'tokens':
      return <DesignSystemManager />;
    case 'utilities':
      return <DesignerUtilities />;
  }
};

export default function App() {
  return (
    <WorkspaceProvider>
      <AppShell>
        <ActiveWorkspaceView />
      </AppShell>
      <ToastHost />
    </WorkspaceProvider>
  );
}
