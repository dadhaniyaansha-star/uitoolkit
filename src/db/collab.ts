import crypto from 'crypto';
import { and, desc, eq, inArray, or } from 'drizzle-orm';
import { db } from './index.ts';
import {
  sessionParticipants,
  sharedSessions,
  teamMembers,
  teams,
  users,
} from './schema.ts';

const CURSOR_PALETTE = [
  '#2563EB',
  '#0F766E',
  '#D97706',
  '#DC2626',
  '#7C3AED',
  '#DB2777',
  '#0284C7',
  '#15803D',
];

function pickCursorColor(uid: string): string {
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = (hash * 31 + uid.charCodeAt(i)) >>> 0;
  }
  return CURSOR_PALETTE[hash % CURSOR_PALETTE.length];
}

function generateInviteCode(length = 8): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

export async function getOrCreateUser(params: {
  uid: string;
  email: string;
  displayName?: string | null;
  avatarUrl?: string | null;
}) {
  const safeName =
    params.displayName?.trim() ||
    params.email.split('@')[0] ||
    'Designer';
  const defaultColor = pickCursorColor(params.uid);

  try {
    const result = await db
      .insert(users)
      .values({
        uid: params.uid,
        email: params.email,
        displayName: safeName.slice(0, 60),
        avatarUrl: params.avatarUrl ?? null,
        cursorColor: defaultColor,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: params.email,
          displayName: safeName.slice(0, 60),
          avatarUrl: params.avatarUrl ?? null,
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database query failed (getOrCreateUser):', error);
    throw new Error('Unable to synchronize user profile.', { cause: error });
  }
}

export async function updateUserCursorColor(uid: string, cursorColor: string) {
  try {
    const updated = await db
      .update(users)
      .set({ cursorColor })
      .where(eq(users.uid, uid))
      .returning();
    return updated[0] ?? null;
  } catch (error) {
    console.error('Database query failed (updateUserCursorColor):', error);
    throw new Error('Unable to update cursor color.', { cause: error });
  }
}

export async function getUserTeams(uid: string) {
  try {
    const memberships = await db
      .select({
        teamId: teams.id,
        name: teams.name,
        inviteCode: teams.inviteCode,
        ownerUid: teams.ownerUid,
        createdAt: teams.createdAt,
        role: teamMembers.role,
      })
      .from(teamMembers)
      .innerJoin(teams, eq(teamMembers.teamId, teams.id))
      .where(eq(teamMembers.userUid, uid))
      .orderBy(desc(teams.createdAt));

    if (memberships.length === 0) return [];

    const teamIds = memberships.map((m) => m.teamId);
    const allMembers = await db
      .select({
        teamId: teamMembers.teamId,
        uid: users.uid,
        displayName: users.displayName,
        email: users.email,
        avatarUrl: users.avatarUrl,
        cursorColor: users.cursorColor,
        role: teamMembers.role,
      })
      .from(teamMembers)
      .innerJoin(users, eq(teamMembers.userUid, users.uid))
      .where(inArray(teamMembers.teamId, teamIds));

    return memberships.map((team) => ({
      id: team.teamId,
      name: team.name,
      inviteCode: team.inviteCode,
      ownerUid: team.ownerUid,
      role: team.role,
      createdAt: team.createdAt.toISOString(),
      members: allMembers
        .filter((m) => m.teamId === team.teamId)
        .map((m) => ({
          uid: m.uid,
          displayName: m.displayName,
          email: m.email,
          avatarUrl: m.avatarUrl,
          cursorColor: m.cursorColor,
          role: m.role,
        })),
    }));
  } catch (error) {
    console.error('Database query failed (getUserTeams):', error);
    throw new Error('Unable to load teams.', { cause: error });
  }
}

export async function createTeam(ownerUid: string, name: string) {
  try {
    const inviteCode = generateInviteCode(8);
    const [team] = await db
      .insert(teams)
      .values({
        name: name.trim().slice(0, 64),
        inviteCode,
        ownerUid,
      })
      .returning();

    await db
      .insert(teamMembers)
      .values({
        teamId: team.id,
        userUid: ownerUid,
        role: 'owner',
      })
      .onConflictDoNothing();

    // Provision a default shared workspace session for the team
    const sessionId = `sess_${crypto.randomBytes(8).toString('hex')}`;
    const shareCode = generateInviteCode(8);
    await db.insert(sharedSessions).values({
      id: sessionId,
      name: `${team.name} Live Canvas`,
      teamId: team.id,
      ownerUid,
      shareCode,
      activeTool: 'dashboard',
    });

    await db
      .insert(sessionParticipants)
      .values({
        sessionId,
        userUid: ownerUid,
      })
      .onConflictDoNothing();

    const userTeams = await getUserTeams(ownerUid);
    return userTeams.find((t) => t.id === team.id) ?? null;
  } catch (error) {
    console.error('Database query failed (createTeam):', error);
    throw new Error('Unable to create team.', { cause: error });
  }
}

export async function joinTeamByCode(userUid: string, inviteCode: string) {
  try {
    const code = inviteCode.trim().toUpperCase();
    const [team] = await db
      .select()
      .from(teams)
      .where(eq(teams.inviteCode, code));

    if (!team) {
      return { ok: false as const, error: 'No team matches that invite code.' };
    }

    await db
      .insert(teamMembers)
      .values({
        teamId: team.id,
        userUid,
        role: 'member',
      })
      .onConflictDoNothing();

    const userTeams = await getUserTeams(userUid);
    const joined = userTeams.find((t) => t.id === team.id);
    return { ok: true as const, team: joined ?? null };
  } catch (error) {
    console.error('Database query failed (joinTeamByCode):', error);
    throw new Error('Unable to join team.', { cause: error });
  }
}

export async function leaveTeam(userUid: string, teamId: number) {
  try {
    await db
      .delete(teamMembers)
      .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.userUid, userUid)));

    const remaining = await db
      .select({ id: teamMembers.id })
      .from(teamMembers)
      .where(eq(teamMembers.teamId, teamId));

    if (remaining.length === 0) {
      await db.delete(teams).where(eq(teams.id, teamId));
    }
    return true;
  } catch (error) {
    console.error('Database query failed (leaveTeam):', error);
    throw new Error('Unable to leave team.', { cause: error });
  }
}

export async function getUserSessions(uid: string) {
  try {
    const memberTeams = await db
      .select({ teamId: teamMembers.teamId })
      .from(teamMembers)
      .where(eq(teamMembers.userUid, uid));
    const teamIds = memberTeams.map((m) => m.teamId);

    const participantRows = await db
      .select({ sessionId: sessionParticipants.sessionId })
      .from(sessionParticipants)
      .where(eq(sessionParticipants.userUid, uid));
    const directIds = participantRows.map((p) => p.sessionId);

    if (teamIds.length === 0 && directIds.length === 0) {
      return [];
    }

    const condition =
      teamIds.length > 0 && directIds.length > 0
        ? or(inArray(sharedSessions.teamId, teamIds), inArray(sharedSessions.id, directIds))
        : teamIds.length > 0
        ? inArray(sharedSessions.teamId, teamIds)
        : inArray(sharedSessions.id, directIds);

    const rows = await db
      .select()
      .from(sharedSessions)
      .where(condition)
      .orderBy(desc(sharedSessions.createdAt));

    return rows.map((s) => ({
      id: s.id,
      name: s.name,
      teamId: s.teamId,
      ownerUid: s.ownerUid,
      shareCode: s.shareCode,
      activeTool: s.activeTool,
      createdAt: s.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error('Database query failed (getUserSessions):', error);
    throw new Error('Unable to load shared workspace sessions.', { cause: error });
  }
}

export async function createSharedSession(
  ownerUid: string,
  name: string,
  teamId?: number | null,
  activeTool = 'dashboard'
) {
  try {
    if (teamId !== null && teamId !== undefined) {
      const membership = await db
        .select({ id: teamMembers.id })
        .from(teamMembers)
        .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.userUid, ownerUid)));
      if (membership.length === 0) {
        return { ok: false as const, error: 'You are not a member of that team.' };
      }
    }

    const sessionId = `sess_${crypto.randomBytes(8).toString('hex')}`;
    const shareCode = generateInviteCode(8);
    const [created] = await db
      .insert(sharedSessions)
      .values({
        id: sessionId,
        name: name.trim().slice(0, 64),
        teamId: teamId ?? null,
        ownerUid,
        shareCode,
        activeTool,
      })
      .returning();

    await db
      .insert(sessionParticipants)
      .values({
        sessionId: created.id,
        userUid: ownerUid,
      })
      .onConflictDoNothing();

    return {
      ok: true as const,
      session: {
        id: created.id,
        name: created.name,
        teamId: created.teamId,
        ownerUid: created.ownerUid,
        shareCode: created.shareCode,
        activeTool: created.activeTool,
        createdAt: created.createdAt.toISOString(),
      },
    };
  } catch (error) {
    console.error('Database query failed (createSharedSession):', error);
    throw new Error('Unable to create shared session.', { cause: error });
  }
}

export async function joinSharedSession(userUid: string, codeOrId: string) {
  try {
    const trimmed = codeOrId.trim();
    const upper = trimmed.toUpperCase();

    const [session] = await db
      .select()
      .from(sharedSessions)
      .where(or(eq(sharedSessions.id, trimmed), eq(sharedSessions.shareCode, upper)));

    if (!session) {
      return { ok: false as const, error: 'No shared workspace session found for that code or link.' };
    }

    await db
      .insert(sessionParticipants)
      .values({
        sessionId: session.id,
        userUid,
      })
      .onConflictDoNothing();

    return {
      ok: true as const,
      session: {
        id: session.id,
        name: session.name,
        teamId: session.teamId,
        ownerUid: session.ownerUid,
        shareCode: session.shareCode,
        activeTool: session.activeTool,
        createdAt: session.createdAt.toISOString(),
      },
    };
  } catch (error) {
    console.error('Database query failed (joinSharedSession):', error);
    throw new Error('Unable to join shared session.', { cause: error });
  }
}

export async function authorizeRoomAccess(
  userUid: string,
  roomType: 'team' | 'session',
  roomId: string
): Promise<{ authorized: boolean; roomKey: string; roomLabel: string }> {
  try {
    if (roomType === 'team') {
      const numericTeamId = Number(roomId);
      if (!Number.isInteger(numericTeamId) || numericTeamId <= 0) {
        return { authorized: false, roomKey: '', roomLabel: '' };
      }

      const [membership] = await db
        .select({
          teamId: teams.id,
          teamName: teams.name,
        })
        .from(teamMembers)
        .innerJoin(teams, eq(teamMembers.teamId, teams.id))
        .where(and(eq(teamMembers.teamId, numericTeamId), eq(teamMembers.userUid, userUid)));

      if (!membership) {
        return { authorized: false, roomKey: '', roomLabel: '' };
      }

      return {
        authorized: true,
        roomKey: `team:${membership.teamId}`,
        roomLabel: membership.teamName,
      };
    }

    const [session] = await db
      .select()
      .from(sharedSessions)
      .where(eq(sharedSessions.id, roomId));

    if (!session) {
      return { authorized: false, roomKey: '', roomLabel: '' };
    }

    if (session.ownerUid === userUid) {
      return {
        authorized: true,
        roomKey: `session:${session.id}`,
        roomLabel: session.name,
      };
    }

    const [participant] = await db
      .select({ id: sessionParticipants.id })
      .from(sessionParticipants)
      .where(
        and(
          eq(sessionParticipants.sessionId, session.id),
          eq(sessionParticipants.userUid, userUid)
        )
      );

    if (participant) {
      return {
        authorized: true,
        roomKey: `session:${session.id}`,
        roomLabel: session.name,
      };
    }

    if (session.teamId !== null) {
      const [teamMember] = await db
        .select({ id: teamMembers.id })
        .from(teamMembers)
        .where(
          and(
            eq(teamMembers.teamId, session.teamId),
            eq(teamMembers.userUid, userUid)
          )
        );
      if (teamMember) {
        return {
          authorized: true,
          roomKey: `session:${session.id}`,
          roomLabel: session.name,
        };
      }
    }

    return { authorized: false, roomKey: '', roomLabel: '' };
  } catch (error) {
    console.error('Database query failed (authorizeRoomAccess):', error);
    throw new Error('Unable to authorize workspace room access.', { cause: error });
  }
}
