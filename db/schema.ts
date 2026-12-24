import { sqliteTable as table, text, integer, primaryKey, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
export const teams=table('teams',{
  id:text().primaryKey(), name:text().notNull(), slug:text().unique().notNull(), domain:text().notNull(), college:text().notNull(),
  access:text().unique().notNull(), created:integer().notNull(), brief:text(), released:integer(),
  uploads:integer().default(0).notNull(), stage:text(), deadline:integer(),
  file:text(), filename:text(), uploaded:integer()
});
export const members=table('members',{
  pass:text().primaryKey(), team:text().notNull().references(()=>teams.id,{onDelete:'cascade'}), name:text().notNull()
},m=>[index("member_team_idx").on(m.team)]);
export const stamps=table('stamps',{
  pass:text().notNull().references(()=>members.pass,{onDelete:'cascade'}), kind:text().notNull(), time:integer().notNull(), clerk:text().notNull()
}, s=>[primaryKey({columns:[s.pass,s.kind]}),index("stamp_kind_idx").on(s.kind)]);
export const staff=table('staff',{email:text().primaryKey(),permission:text().default('scanner').notNull()});
export const people=table('people',{id:text().primaryKey(),name:text().notNull(),role:text().notNull(), category:text().default('Core team').notNull(), photo:text(),active:integer().notNull(),created:integer().notNull()});
export const programme=table('programme',{
  id:integer().primaryKey(),startDate:text().notNull(),endDate:text().notNull(),startTime:text(),crewLive:integer().notNull().default(0)
});
export const bulletins=table('bulletins',{
  id:text().primaryKey(),message:text().notNull(),active:integer().notNull(),updated:integer().notNull()
});
export const applications=table('applications',{
  id:text().primaryKey(), applicant:text().unique().notNull(), payload:text().notNull(), created:integer().notNull(),
  stage:text().notNull().default('legacy'), demo:integer().notNull().default(0),
  nameKey:text(), utrKey:text(), teamId:text(), updated:integer()
},a=>[uniqueIndex('request_name_idx').on(a.nameKey),uniqueIndex('request_utr_idx').on(a.utrKey),
      uniqueIndex('request_team_idx').on(a.teamId),index('request_queue_idx').on(a.stage,a.demo,a.created)]);
export const paymentSettings=table('payment_settings',{id:text().primaryKey(), payload:text().notNull(), updated:integer().notNull()});
export const passInbox=table('pass_inbox',{
  pass:text().primaryKey(), registration:text().notNull().references(()=>applications.id,{onDelete:'cascade'}),
  recipient:text().notNull(), delivery:text().notNull().default("pending")
},i=>[index("recipient_idx").on(i.recipient), index("registration_idx").on(i.registration)]);
