import React, { useState } from 'react';
import {
  Check,
  Copy,
  Link2,
  LogIn,
  LogOut,
  PauseCircle,
  Plus,
  RefreshCw,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { copyToClipboard } from '../../utils/exporters';
import { TOOL_CATALOG } from '../../data/toolCatalog';

interface CollaborationPanelProps {
  open: boolean;
  onClose: () => void;
}

const CURSOR_COLOR_CHOICES = [
  '#2563EB',
  '#0F766E',
  '#D97706',
  '#DC2626',
  '#7C3AED',
  '#DB2777',
  '#0284C7',
  '#15803D',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || 'U';
}

const AvatarCircle: React.FC<{
  src: string | null;
  name: string;
  accentColor: string;
  sizeClass?: string;
}> = ({ src, name, accentColor, sizeClass = 'w-8 h-8 text-xs' }) => {
  const [failed, setFailed] = useState(false);

  return (
    <div
      style={{ borderColor: accentColor }}
      className={`${sizeClass} rounded-lg border-2 overflow-hidden bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-semibold text-slate-700 dark:text-slate-200 shrink-0`}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span>{getInitials(name)}</span>
      )}
    </div>
  );
};

export const CollaborationPanel: React.FC<CollaborationPanelProps> = ({ open, onClose }) => {
  const {
    authLoading,
    isSignedIn,
    collabProfile,
    teams,
    sessions,
    collabMode,
    activeTeamId,
    activeSessionId,
    activeRoomLabel,
    collabStatus,
    collabError,
    remoteCursors,
    signInWithGoogle,
    signOutCollab,
    refreshCollabWorkspace,
    createTeam,
    joinTeam,
    leaveTeamById,
    selectTeamRoom,
    createSharedSession,
    joinSharedSession,
    selectSessionRoom,
    pauseCollab,
    updateCursorColor,
    setActiveTool,
    notify,
  } = useWorkspace();

  const [newTeamName, setNewTeamName] = useState('');
  const [joinTeamCode, setJoinTeamCode] = useState('');
  const [newSessionName, setNewSessionName] = useState('');
  const [joinSessionCode, setJoinSessionCode] = useState('');
  const [busyAction, setBusyAction] = useState<string | null>(null);

  if (!open) return null;

  const peerList = Object.values(remoteCursors);

  const handleCopyInviteLink = async (type: 'team' | 'session', code: string, label: string) => {
    const url = new URL(window.location.href);
    url.search = '';
    url.searchParams.set(type, code);
    const ok = await copyToClipboard(url.toString());
    if (ok) {
      notify(`Copied invite link for "${label}"`);
    }
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;
    setBusyAction('create-team');
    const created = await createTeam(newTeamName.trim());
    if (created) setNewTeamName('');
    setBusyAction(null);
  };

  const handleJoinTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinTeamCode.trim()) return;
    setBusyAction('join-team');
    const joined = await joinTeam(joinTeamCode.trim());
    if (joined) setJoinTeamCode('');
    setBusyAction(null);
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = newSessionName.trim() || 'Shared Design Session';
    setBusyAction('create-session');
    const created = await createSharedSession(label, activeTeamId);
    if (created) setNewSessionName('');
    setBusyAction(null);
  };

  const handleJoinSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinSessionCode.trim()) return;
    setBusyAction('join-session');
    const joined = await joinSharedSession(joinSessionCode.trim());
    if (joined) setJoinSessionCode('');
    setBusyAction(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Real-Time Collaboration"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Users className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                Team & Shared Sessions
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Live avatar cursor tracking across the design canvas
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close collaboration panel"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {collabError && (
            <div
              role="alert"
              className="p-3 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300"
            >
              {collabError}
            </div>
          )}

          {authLoading ? (
            <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
              Checking sign-in session...
            </div>
          ) : !isSignedIn ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 p-6 text-center space-y-4">
              <Users className="w-8 h-8 text-blue-600 dark:text-blue-400 mx-auto" />
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Sign in to collaborate in real time
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-sm mx-auto">
                  Create or join a design team and share live workspace sessions so teammates can see your avatar and cursor movements directly on the canvas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign in with Google</span>
              </button>
            </div>
          ) : (
            <>
              {/* Active User Profile & Cursor Badge Color */}
              {collabProfile && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <AvatarCircle
                        src={collabProfile.avatarUrl}
                        name={collabProfile.displayName}
                        accentColor={collabProfile.cursorColor}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {collabProfile.displayName}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {collabProfile.email}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void refreshCollabWorkspace()}
                        aria-label="Refresh teams and sessions"
                        title="Refresh teams & sessions"
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void signOutCollab()}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Cursor Badge Color
                    </span>
                    <div className="flex items-center gap-1.5">
                      {CURSOR_COLOR_CHOICES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => void updateCursorColor(c)}
                          aria-label={`Use cursor color ${c}`}
                          style={{ backgroundColor: c }}
                          className={`w-5 h-5 rounded cursor-pointer transition-transform ${
                            collabProfile.cursorColor === c
                              ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-slate-100 dark:ring-offset-slate-900 scale-110'
                              : 'hover:scale-110'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Active Room Status & Connected Collaborators */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {collabMode === 'off'
                        ? 'Live Cursor Sharing Paused'
                        : activeRoomLabel ?? (collabMode === 'team' ? 'Team Canvas' : 'Shared Session')}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {collabMode === 'off'
                        ? 'Select a team or shared session below to broadcast cursors'
                        : `${collabStatus === 'connected' ? 'Connected' : collabStatus === 'connecting' ? 'Connecting...' : 'Disconnected'} · ${peerList.length} ${peerList.length === 1 ? 'teammate' : 'teammates'} active`}
                    </div>
                  </div>
                  {collabMode !== 'off' && (
                    <button
                      type="button"
                      onClick={pauseCollab}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <PauseCircle className="w-3.5 h-3.5" />
                      <span>Pause</span>
                    </button>
                  )}
                </div>

                {peerList.length > 0 && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                    {peerList.map((peer) => {
                      const toolLabel =
                        TOOL_CATALOG.find((t) => t.id === peer.activeTool)?.name ?? peer.activeTool;
                      return (
                        <div
                          key={peer.uid}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <AvatarCircle
                              src={peer.avatarUrl}
                              name={peer.displayName}
                              accentColor={peer.cursorColor}
                              sizeClass="w-7 h-7 text-[11px]"
                            />
                            <div className="min-w-0">
                              <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
                                {peer.displayName}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                Viewing {toolLabel}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTool(peer.activeTool);
                              onClose();
                            }}
                            className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            Follow View
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Single-Team Collaboration */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Your Design Teams ({teams.length})
                  </h3>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Teammates share live cursor movement automatically
                  </span>
                </div>

                <form onSubmit={handleCreateTeam} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newTeamName}
                    onChange={(e) => setNewTeamName(e.target.value)}
                    placeholder="New team name (e.g. Brand Systems)"
                    className="flex-1 min-w-0 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={busyAction === 'create-team' || !newTeamName.trim()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create Team</span>
                  </button>
                </form>

                <form onSubmit={handleJoinTeam} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={joinTeamCode}
                    onChange={(e) => setJoinTeamCode(e.target.value.toUpperCase())}
                    placeholder="Enter team invite code"
                    className="flex-1 min-w-0 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs uppercase"
                  />
                  <button
                    type="submit"
                    disabled={busyAction === 'join-team' || !joinTeamCode.trim()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Join Team</span>
                  </button>
                </form>

                {teams.length > 0 && (
                  <div className="space-y-2.5">
                    {teams.map((team) => {
                      const isActiveRoom = collabMode === 'team' && activeTeamId === team.id;
                      return (
                        <div
                          key={team.id}
                          className={`rounded-xl border p-3.5 space-y-3 ${
                            isActiveRoom
                              ? 'border-blue-500 bg-blue-50/40 dark:bg-blue-950/25'
                              : 'border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                                {team.name}
                              </div>
                              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                                Code: {team.inviteCode} · {team.members.length}{' '}
                                {team.members.length === 1 ? 'member' : 'members'}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => selectTeamRoom(team.id)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                                  isActiveRoom
                                    ? 'bg-blue-600 text-white'
                                    : 'border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                              >
                                {isActiveRoom && <Check className="w-3 h-3" />}
                                <span>{isActiveRoom ? 'Active' : 'Use Canvas'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleCopyInviteLink('team', team.inviteCode, team.name)
                                }
                                title="Copy team invite URL"
                                className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                <Link2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void leaveTeamById(team.id)}
                                className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                              >
                                Leave
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {team.members.map((m) => (
                              <div
                                key={m.uid}
                                title={`${m.displayName} (${m.email})`}
                                className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-300"
                              >
                                <AvatarCircle
                                  src={m.avatarUrl}
                                  name={m.displayName}
                                  accentColor={m.cursorColor}
                                  sizeClass="w-6 h-6 text-[10px]"
                                />
                                <span className="max-w-[110px] truncate">{m.displayName}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Shared Workspace Sessions */}
              <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Shared Workspace Sessions ({sessions.length})
                  </h3>
                </div>

                <form onSubmit={handleCreateSession} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newSessionName}
                    onChange={(e) => setNewSessionName(e.target.value)}
                    placeholder="Session name (e.g. Button Review)"
                    className="flex-1 min-w-0 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={busyAction === 'create-session'}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New Session</span>
                  </button>
                </form>

                <form onSubmit={handleJoinSession} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={joinSessionCode}
                    onChange={(e) => setJoinSessionCode(e.target.value)}
                    placeholder="Join by session code or ID"
                    className="flex-1 min-w-0 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
                  />
                  <button
                    type="submit"
                    disabled={busyAction === 'join-session' || !joinSessionCode.trim()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Join</span>
                  </button>
                </form>

                {sessions.length > 0 && (
                  <div className="space-y-2">
                    {sessions.map((sess) => {
                      const isActive = collabMode === 'session' && activeSessionId === sess.id;
                      return (
                        <div
                          key={sess.id}
                          className={`flex items-center justify-between gap-2 p-3 rounded-lg border ${
                            isActive
                              ? 'border-blue-500 bg-blue-50/40 dark:bg-blue-950/25'
                              : 'border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                              {sess.name}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                              Code: {sess.shareCode}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => selectSessionRoom(sess.id)}
                              className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                                isActive
                                  ? 'bg-blue-600 text-white'
                                  : 'border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              {isActive ? 'Active' : 'Enter'}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await copyToClipboard(sess.shareCode);
                                notify(`Copied code ${sess.shareCode}`);
                              }}
                              title="Copy session code"
                              className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopyInviteLink('session', sess.id, sess.name)
                              }
                              title="Copy shareable session URL"
                              className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Link2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
