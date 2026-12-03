import { eq, inArray, like, count } from "drizzle-orm";
import { db } from "./client";
import { categories, tags, pieces, pieceTags, looks, lookTags, lookItems } from "./schema";

// ---------- Categorias ----------
export async function getOrCreateCategory(name: string) {
  const existing = await db.query.categories.findFirst({
    where: eq(categories.name, name),
  });
  if (existing) return existing;

  const [created] = await db.insert(categories).values({ name }).returning();
  return created;
}

export async function listCategories() {
  return db.select().from(categories).orderBy(categories.name);
}

// Mesma lógica do searchTags: vazio retorna a lista completa (sugestões
// visíveis já no foco), texto parcial filtra por substring.
export async function searchCategories(query: string) {
  const clean = query.trim();
  if (clean.length === 0) return db.select().from(categories).orderBy(categories.name).limit(8);
  return db.select().from(categories).where(like(categories.name, `%${clean}%`)).limit(8);
}

export async function renameCategory(id: number, newName: string) {
  await db.update(categories).set({ name: newName.trim() }).where(eq(categories.id, id));
}

/** Retorna quantas peças usam esta categoria. */
export async function countPiecesByCategory(categoryId: number): Promise<number> {
  const result = await db.select({ count: count() }).from(pieces).where(eq(pieces.categoryId, categoryId));
  return result[0].count;
}

export async function countAllPieces(): Promise<number> {
  const result = await db.select({ count: count() }).from(pieces);
  return result[0].count;
}

/**
 * Exclui a categoria somente se nenhuma peça a usar.
 * Retorna { deleted: true } ou { deleted: false, count: N }.
 */
export async function deleteCategory(categoryId: number) {
  const total = await countPiecesByCategory(categoryId);
  if (total > 0) return { deleted: false, count: total };
  await db.delete(categories).where(eq(categories.id, categoryId));
  return { deleted: true, count: 0 };
}

// ---------- Tags ----------
export async function getOrCreateTag(name: string) {
  const existing = await db.query.tags.findFirst({ where: eq(tags.name, name) });
  if (existing) return existing;

  const [created] = await db.insert(tags).values({ name }).returning();
  return created;
}

// Busca por substring (case-insensitive no SQLite por padrão para ASCII).
// Query vazia retorna a lista completa — assim as sugestões aparecem
// assim que o campo ganha foco, antes do usuário digitar qualquer letra.
export async function searchTags(query: string) {
  const clean = query.trim();
  if (clean.length === 0) return db.select().from(tags).orderBy(tags.name).limit(8);
  return db.select().from(tags).where(like(tags.name, `%${clean}%`)).limit(8);
}

export async function listTags() {
  return db.select().from(tags).orderBy(tags.name);
}

export async function renameTag(id: number, newName: string) {
  await db.update(tags).set({ name: newName.trim() }).where(eq(tags.id, id));
}

/** Exclui a tag e todos os vínculos com peças e looks (cascade no schema). */
export async function deleteTag(tagId: number) {
  await db.delete(pieceTags).where(eq(pieceTags.tagId, tagId));
  await db.delete(lookTags).where(eq(lookTags.tagId, tagId));
  await db.delete(tags).where(eq(tags.id, tagId));
}

// ---------- Peças ----------
type CreatePieceInput = {
  imageUri: string;
  categoryName: string;
  tagNames: string[];
};

export async function createPiece({ imageUri, categoryName, tagNames }: CreatePieceInput) {
  const category = await getOrCreateCategory(categoryName);

  const [piece] = await db
    .insert(pieces)
    .values({ imageUri, categoryId: category.id })
    .returning();

  for (const tagName of tagNames) {
    const tag = await getOrCreateTag(tagName);
    await db.insert(pieceTags).values({ pieceId: piece.id, tagId: tag.id });
  }

  return piece;
}

export async function listPieces() {
  return db.query.pieces.findMany({
    with: {
      category: true,
      pieceTags: { with: { tag: true } },
    },
    orderBy: (p, { desc }) => [desc(p.createdAt)],
  });
}

export async function deletePiece(pieceId: number) {
  await db.delete(pieces).where(eq(pieces.id, pieceId));
}

// ---------- Looks ----------
type SaveLookItemInput = {
  pieceId: number;
  posX: number;
  posY: number;
  scale: number;
  rotation: number;
  zIndex: number;
};

type SaveLookInput = {
  name?: string;
  coverUri: string;
  tagNames: string[];
  items: SaveLookItemInput[];
};

export async function saveLook({ name, coverUri, tagNames, items }: SaveLookInput) {
  const [look] = await db.insert(looks).values({ name, coverUri }).returning();

  for (const tagName of tagNames) {
    const tag = await getOrCreateTag(tagName);
    await db.insert(lookTags).values({ lookId: look.id, tagId: tag.id });
  }

  if (items.length > 0) {
    await db.insert(lookItems).values(items.map((item) => ({ ...item, lookId: look.id })));
  }

  return look;
}

export async function listLooks() {
  return db.query.looks.findMany({
    with: {
      lookTags: { with: { tag: true } },
    },
    orderBy: (l, { desc }) => [desc(l.createdAt)],
  });
}

export async function getLookWithItems(lookId: number) {
  return db.query.looks.findFirst({
    where: eq(looks.id, lookId),
    with: {
      lookTags: { with: { tag: true } },
      lookItems: { with: { piece: true } },
    },
  });
}

export async function deleteLook(lookId: number) {
  await db.delete(looks).where(eq(looks.id, lookId));
}

// ---------- Filtro por tags (Guarda-roupa / Looks) ----------
export async function listPiecesByTags(tagNames: string[]) {
  if (tagNames.length === 0) return listPieces();

  const matchingTagIds = await db
    .select({ id: tags.id })
    .from(tags)
    .where(inArray(tags.name, tagNames));

  const pieceIds = await db
    .select({ pieceId: pieceTags.pieceId })
    .from(pieceTags)
    .where(inArray(pieceTags.tagId, matchingTagIds.map((t) => t.id)));

  return db.query.pieces.findMany({
    where: inArray(pieces.id, pieceIds.map((p) => p.pieceId)),
    with: { category: true, pieceTags: { with: { tag: true } } },
  });
}

