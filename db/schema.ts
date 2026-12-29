import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core'
export const matches = sqliteTable('matches', {
  code: text('code').primaryKey(),
  blue: text('blue').notNull(),
  red: text('red'),
  state: text('state').notNull(),
  version: integer('version').notNull(),
  expires: integer('expires').notNull(),
})
