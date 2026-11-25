import { relations } from 'drizzle-orm';
import {
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull(),
  avatarUrl: text('avatar_url'),
  cursorColor: text('cursor_color').notNull().default('#2563EB'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const teams = pgTable('teams', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  inviteCode: text('invite_code').notNull().unique(),
  ownerUid: text('owner_uid')
    .references(() => users.uid, { onDelete: 'cascade' })
    .notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const teamMembers = pgTable(
  'team_members',
  {
    id: serial('id').primaryKey(),
    teamId: integer('team_id')
      .references(() => teams.id, { onDelete: 'cascade' })
      .notNull(),
    userUid: text('user_uid')
      .references(() => users.uid, { onDelete: 'cascade' })
      .notNull(),
    role: text('role').notNull().default('member'),
    joinedAt: timestamp('joined_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('team_members_team_user_idx').on(table.teamId, table.userUid),
  ]
);

export const sharedSessions = pgTable('shared_sessions', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  teamId: integer('team_id').references(() => teams.id, { onDelete: 'cascade' }),
  ownerUid: text('owner_uid')
    .references(() => users.uid, { onDelete: 'cascade' })
    .notNull(),
  shareCode: text('share_code').notNull().unique(),
  activeTool: text('active_tool').notNull().default('dashboard'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const sessionParticipants = pgTable(
  'session_participants',
  {
    id: serial('id').primaryKey(),
    sessionId: text('session_id')
      .references(() => sharedSessions.id, { onDelete: 'cascade' })
      .notNull(),
    userUid: text('user_uid')
      .references(() => users.uid, { onDelete: 'cascade' })
      .notNull(),
    joinedAt: timestamp('joined_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('session_participants_session_user_idx').on(
      table.sessionId,
      table.userUid
    ),
  ]
);

export const usersRelations = relations(users, ({ many }) => ({
  teamMemberships: many(teamMembers),
  sessionParticipations: many(sessionParticipants),
}));

export const teamsRelations = relations(teams, ({ one, many }) => ({
  owner: one(users, {
    fields: [teams.ownerUid],
    references: [users.uid],
  }),
  members: many(teamMembers),
  sessions: many(sharedSessions),
}));

export const teamMembersRelations = relations(teamMembers, ({ one }) => ({
  team: one(teams, {
    fields: [teamMembers.teamId],
    references: [teams.id],
  }),
  user: one(users, {
    fields: [teamMembers.userUid],
    references: [users.uid],
  }),
}));

export const sharedSessionsRelations = relations(sharedSessions, ({ one, many }) => ({
  team: one(teams, {
    fields: [sharedSessions.teamId],
    references: [teams.id],
  }),
  owner: one(users, {
    fields: [sharedSessions.ownerUid],
    references: [users.uid],
  }),
  participants: many(sessionParticipants),
}));

export const sessionParticipantsRelations = relations(sessionParticipants, ({ one }) => ({
  session: one(sharedSessions, {
    fields: [sessionParticipants.sessionId],
    references: [sharedSessions.id],
  }),
  user: one(users, {
    fields: [sessionParticipants.userUid],
    references: [users.uid],
  }),
}));
