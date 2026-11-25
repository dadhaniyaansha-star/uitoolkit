import React, { useState } from 'react';
import { RemoteCursor } from '../../types/toolkit';
import { useWorkspace } from '../../context/WorkspaceContext';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || 'U';
}

function getContrastTextForHex(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#0F172A' : '#FFFFFF';
}

const CursorBadge: React.FC<{ cursor: RemoteCursor }> = ({ cursor }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const textColor = getContrastTextForHex(cursor.cursorColor);

  return (
    <div
      style={{
        left: `${Math.min(98, Math.max(0, cursor.xPct * 100))}%`,
        transform: `translate3d(0, ${Math.max(0, cursor.yPx)}px, 0)`,
      }}
      className="pointer-events-none absolute top-0 z-40 transition-transform duration-75 ease-out motion-reduce:transition-none will-change-transform"
    >
      {/* Crisp Vector Cursor Pointer */}
      <svg
        width="18"
        height="20"
        viewBox="0 0 18 20"
        fill="none"
        className="-translate-x-[2px] -translate-y-[2px] drop-shadow-sm"
      >
        <path
          d="M2.2 1.8L16.2 8.7L9.6 10.9L7.1 17.6L2.2 1.8Z"
          fill={cursor.cursorColor}
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>

      {/* Collaborator Avatar + Name Badge */}
      <div
        style={{
          backgroundColor: cursor.cursorColor,
          color: textColor,
        }}
        className="ml-3 -mt-1 inline-flex items-center gap-1.5 pl-1 pr-2 py-0.5 rounded-md shadow-md border border-white/30 max-w-[180px]"
      >
        <div className="w-5 h-5 rounded-sm overflow-hidden bg-white/20 flex items-center justify-center shrink-0 text-[10px] font-semibold">
          {cursor.avatarUrl && !imgFailed ? (
            <img
              src={cursor.avatarUrl}
              alt={cursor.displayName}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <span>{getInitials(cursor.displayName)}</span>
          )}
        </div>
        <span className="text-[11px] font-medium truncate leading-tight">
          {cursor.displayName}
        </span>
      </div>
    </div>
  );
};

export const CollaborativeCursorsOverlay: React.FC = () => {
  const { activeTool, collabMode, isSignedIn, remoteCursors } = useWorkspace();

  if (!isSignedIn || collabMode === 'off') {
    return null;
  }

  const visibleCursors = Object.values(remoteCursors).filter(
    (c) => c.visible && c.activeTool === activeTool
  );

  if (visibleCursors.length === 0) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-40"
    >
      {visibleCursors.map((cursor) => (
        <CursorBadge key={cursor.uid} cursor={cursor} />
      ))}
    </div>
  );
};
