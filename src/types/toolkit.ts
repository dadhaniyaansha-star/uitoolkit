export type ToolId =
  | 'dashboard'
  | 'colors'
  | 'buttons'
  | 'typography'
  | 'components'
  | 'layout'
  | 'effects'
  | 'icons'
  | 'playground'
  | 'tokens'
  | 'utilities';

export type ThemeMode = 'light' | 'dark';

export interface SavedPalette {
  id: string;
  name: string;
  colors: string[];
  createdAt: string;
}

export interface ButtonConfig {
  id: string;
  name: string;
  variant: 'primary' | 'secondary' | 'tertiary' | 'outline' | 'ghost' | 'text' | 'destructive';
  label: string;
  bgColor: string;
  textColor: string;
  borderColor: string;
  borderWidth: number;
  hoverBgColor: string;
  hoverTextColor: string;
  hoverBorderColor: string;
  borderRadius: number;
  paddingX: number;
  paddingY: number;
  minHeight: number;
  widthMode: 'auto' | 'full' | 'custom';
  customWidth: number;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  letterSpacing: number;
  iconName: string;
  iconPosition: 'none' | 'left' | 'right';
  shadow: 'none' | 'sm' | 'md' | 'lg';
  opacity: number;
  previewState: 'default' | 'hover' | 'active' | 'focus' | 'disabled' | 'loading';
}

export interface TypographySystem {
  id: string;
  name: string;
  headingFont: string;
  bodyFont: string;
  monoFont: string;
  baseSize: number;
  scaleRatio: number;
  headingWeight: number;
  bodyWeight: number;
  headingLineHeight: number;
  bodyLineHeight: number;
  letterSpacing: number;
  textTransform: 'none' | 'uppercase' | 'capitalize';
}

export interface DesignSystem {
  id: string;
  name: string;
  updatedAt: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    success: string;
    warning: string;
    danger: string;
    neutral: string;
    background: string;
    surface: string;
    text: string;
  };
  typography: {
    headingFont: string;
    bodyFont: string;
    monoFont: string;
    baseSize: number;
    scaleRatio: number;
  };
  spacing: {
    baseUnit: number;
    scale: number[];
  };
  radius: {
    none: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
    full: number;
  };
  shadows: {
    sm: string;
    md: string;
    lg: string;
  };
  breakpoints: {
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
}

export interface CustomSvgIcon {
  id: string;
  name: string;
  svgContent: string;
  createdAt: string;
}

export interface WorkspacePreferences {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  defaultExportFormat: 'css' | 'react' | 'html' | 'json';
  handoffMode: boolean;
}

export interface WorkspaceState {
  preferences: WorkspacePreferences;
  recentTools: ToolId[];
  favoriteTools: ToolId[];
  colorHistory: string[];
  favoriteColors: string[];
  savedPalettes: SavedPalette[];
  savedButtons: ButtonConfig[];
  savedTypography: TypographySystem[];
  favoriteIcons: string[];
  customIcons: CustomSvgIcon[];
  designSystems: DesignSystem[];
  activeDesignSystemId: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  type: 'success' | 'error' | 'info';
}

export interface ProjectExportBundle {
  schemaVersion: string;
  exportedAt: string;
  project: {
    name: string;
    activeDesignSystemId: string;
  };
  designTokens: {
    activeSystem: DesignSystem;
    systems: DesignSystem[];
  };
  componentConfigurations: {
    buttons: ButtonConfig[];
    typographySystems: TypographySystem[];
    favoriteIcons: string[];
    customIcons: CustomSvgIcon[];
  };
  colorPalettes: {
    savedPalettes: SavedPalette[];
    favoriteColors: string[];
    colorHistory: string[];
  };
  workspacePreferences: WorkspacePreferences;
  pinnedTools: ToolId[];
}

export type SnapshotKind = 'baseline' | 'auto' | 'manual' | 'pre-revert';

export interface WorkspaceSnapshot {
  id: string;
  version: number;
  label: string;
  kind: SnapshotKind;
  createdAt: string;
  changeNumber: number;
  summary: string;
  state: WorkspaceState;
}

export interface VersionHistoryState {
  snapshots: WorkspaceSnapshot[];
  totalChanges: number;
  changesSinceLastSnapshot: number;
  nextVersion: number;
}

export interface CollabUserProfile {
  uid: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  cursorColor: string;
}

export interface CollabTeamMember {
  uid: string;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  cursorColor: string;
  role: string;
}

export interface CollabTeam {
  id: number;
  name: string;
  inviteCode: string;
  ownerUid: string;
  role: string;
  createdAt: string;
  members: CollabTeamMember[];
}

export interface CollabSession {
  id: string;
  name: string;
  teamId: number | null;
  ownerUid: string;
  shareCode: string;
  activeTool: string;
  createdAt: string;
}

export interface RemoteCursor {
  uid: string;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  cursorColor: string;
  xPct: number;
  yPx: number;
  activeTool: ToolId;
  visible: boolean;
  updatedAt: number;
}

export type CollabRoomMode = 'off' | 'team' | 'session';
export type CollabConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

