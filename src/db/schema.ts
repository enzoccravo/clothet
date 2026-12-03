import { sqliteTable, integer, text, real } from "drizzle-orm/sqlite-core";
import { relations } from "drizzle-orm";

// ---------- Categoria (1:N com Peça) ----------
export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
});

// ---------- Tag (N:N com Peça e com Look) ----------
export const tags = sqliteTable("tags", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
});

// ---------- Peça ----------
export const pieces = sqliteTable("pieces", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  imageUri: text("image_uri").notNull(),
  categoryId: integer("category_id")
    .notNull()
    .references(() => categories.id),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// ---------- Junção Peça <-> Tag ----------
export const pieceTags = sqliteTable("piece_tags", {
  pieceId: integer("piece_id")
    .notNull()
    .references(() => pieces.id, { onDelete: "cascade" }),
  tagId: integer("tag_id")
    .notNull()
    .references(() => tags.id, { onDelete: "cascade" }),
});

// ---------- Look ----------
export const looks = sqliteTable("looks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name"),
  coverUri: text("cover_uri"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// ---------- Junção Look <-> Tag ----------
export const lookTags = sqliteTable("look_tags", {
  lookId: integer("look_id")
    .notNull()
    .references(() => looks.id, { onDelete: "cascade" }),
  tagId: integer("tag_id")
    .notNull()
    .references(() => tags.id, { onDelete: "cascade" }),
});

// ---------- Item dentro de um Look (estado do canvas) ----------
export const lookItems = sqliteTable("look_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  lookId: integer("look_id")
    .notNull()
    .references(() => looks.id, { onDelete: "cascade" }),
  pieceId: integer("piece_id")
    .notNull()
    .references(() => pieces.id),
  posX: real("pos_x").notNull(),
  posY: real("pos_y").notNull(),
  scale: real("scale").notNull().default(1),
  rotation: real("rotation").notNull().default(0),
  zIndex: integer("z_index").notNull().default(0),
});

// ---------- Relations (usadas pelo Drizzle nas queries aninhadas) ----------
export const categoriesRelations = relations(categories, ({ many }) => ({
  pieces: many(pieces),
}));

export const piecesRelations = relations(pieces, ({ one, many }) => ({
  category: one(categories, {
    fields: [pieces.categoryId],
    references: [categories.id],
  }),
  pieceTags: many(pieceTags),
  lookItems: many(lookItems),
}));

export const tagsRelations = relations(tags, ({ many }) => ({
  pieceTags: many(pieceTags),
  lookTags: many(lookTags),
}));

export const pieceTagsRelations = relations(pieceTags, ({ one }) => ({
  piece: one(pieces, { fields: [pieceTags.pieceId], references: [pieces.id] }),
  tag: one(tags, { fields: [pieceTags.tagId], references: [tags.id] }),
}));

export const looksRelations = relations(looks, ({ many }) => ({
  lookTags: many(lookTags),
  lookItems: many(lookItems),
}));

export const lookTagsRelations = relations(lookTags, ({ one }) => ({
  look: one(looks, { fields: [lookTags.lookId], references: [looks.id] }),
  tag: one(tags, { fields: [lookTags.tagId], references: [tags.id] }),
}));

export const lookItemsRelations = relations(lookItems, ({ one }) => ({
  look: one(looks, { fields: [lookItems.lookId], references: [looks.id] }),
  piece: one(pieces, { fields: [lookItems.pieceId], references: [pieces.id] }),
}));
