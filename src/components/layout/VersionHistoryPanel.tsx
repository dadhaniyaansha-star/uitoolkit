import React, { useState } from 'react';
import { Check, History, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { SnapshotKind } from '../../types/toolkit';

interface VersionHistoryPanelProps {
  open: boolean;
  onClose: () => void;
}

const KIND_LABELS: Record<SnapshotKind, string> = {
  auto: 'Auto-snapshot',
  manual: 'Manual checkpoint',
  baseline: 'Baseline',
  'pre-revert': 'Safety backup',
};

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export const VersionHistoryPanel: React.FC<VersionHistoryPanelProps> = ({ open, onClose }) => {
  const {
    snapshots,
    totalChanges,
    changesSinceLastSnapshot,
    snapshotInterval,
    isSnapshotActive,
    createManualSnapshot,
    revertToSnapshot,
    deleteSnapshot,
    clearVersionHistory,
  } = useWorkspace();

  const [checkpointLabel, setCheckpointLabel] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  if (!open) return null;

  const progressPct = Math.min(100, Math.round((changesSinceLastSnapshot / snapshotInterval) * 100));
  const changesRemaining = Math.max(0, snapshotInterval - changesSinceLastSnapshot);

  const handleSaveCheckpoint = (e: React.FormEvent) => {
    e.preventDefault();
    createManualSnapshot(checkpointLabel);
    setCheckpointLabel('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="version-history-title"
        className="w-full max-w-md h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <h2
                id="version-history-title"
                className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate"
              >
                Version History
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Automatic snapshots every {snapshotInterval} workspace changes
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close version history"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Auto-snapshot progress & manual checkpoint */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3 shrink-0">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300 font-mono tabular-nums">
                {changesSinceLastSnapshot} / {snapshotInterval} changes
              </span>
              <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {changesRemaining === snapshotInterval
                  ? `${snapshotInterval} edits to next snapshot`
                  : `${changesRemaining} edit${changesRemaining === 1 ? '' : 's'} left · ${totalChanges} total`}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full bg-blue-600 transition-[width] duration-150"
              />
            </div>
          </div>

          <form onSubmit={handleSaveCheckpoint} className="flex items-center gap-2">
            <input
              type="text"
              value={checkpointLabel}
              onChange={(e) => setCheckpointLabel(e.target.value)}
              placeholder="Checkpoint label (optional)..."
              className="flex-1 min-w-0 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Save Snapshot</span>
            </button>
          </form>
        </div>

        {/* Snapshot Timeline */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
          {snapshots.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No snapshots recorded yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Snapshots are saved automatically every {snapshotInterval} edits, or you can save a manual checkpoint above.
              </p>
            </div>
          ) : (
            snapshots.map((snap) => {
              const activeSys =
                snap.state.designSystems.find((d) => d.id === snap.state.activeDesignSystemId) ??
                snap.state.designSystems[0];
              const isCurrent = isSnapshotActive(snap);
              const swatches = activeSys
                ? [
                    activeSys.colors.primary,
                    activeSys.colors.secondary,
                    activeSys.colors.accent,
                    activeSys.colors.success,
                    activeSys.colors.background,
                  ]
                : [];

              return (
                <div
                  key={snap.id}
                  className={`px-5 py-4 space-y-2.5 transition-colors ${
                    isCurrent ? 'bg-blue-50/40 dark:bg-blue-950/20' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        <span>v{snap.version}</span>
                        <span aria-hidden="true">·</span>
                        <span>{KIND_LABELS[snap.kind]}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatTimestamp(snap.createdAt)}</span>
                      </div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate mt-0.5">
                        {snap.label}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => deleteSnapshot(snap.id)}
                      aria-label={`Delete snapshot ${snap.label}`}
                      className="p-1 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {snap.summary}
                  </p>

                  <div className="flex items-center justify-between gap-3 pt-0.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="flex items-center gap-1 shrink-0" aria-label="Snapshot theme colors">
                        {swatches.map((hex, i) => (
                          <span
                            key={`${snap.id}-sw-${i}`}
                            style={{ backgroundColor: hex }}
                            className="w-3.5 h-3.5 rounded-sm border border-slate-300/80 dark:border-slate-700"
                          />
                        ))}
                      </div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
                        {snap.changeNumber} edits · {snap.state.savedPalettes.length} pal ·{' '}
                        {snap.state.savedButtons.length} btn
                      </span>
                    </div>

                    {isCurrent ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 whitespace-nowrap shrink-0">
                        <Check className="w-3.5 h-3.5" />
                        <span>Active State</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => revertToSnapshot(snap.id)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Revert</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex items-center justify-between gap-3 shrink-0">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {snapshots.length} snapshot{snapshots.length === 1 ? '' : 's'} stored
          </span>
          {snapshots.length > 0 && (
            !confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="text-xs font-medium text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Clear History
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    clearVersionHistory();
                    setConfirmClear(false);
                  }}
                  className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-700 text-white text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )
          )}
        </div>
      </aside>
    </div>
  );
};
