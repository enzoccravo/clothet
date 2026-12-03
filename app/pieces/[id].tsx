import { useEffect, useState } from "react";
import { View, Text, Image, Pressable, ActivityIndicator, ScrollView, KeyboardAvoidingView, Platform } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/tokens";
import { db } from "@/db/client";
import { eq } from "drizzle-orm";
import { pieces, pieceTags, lookItems } from "@/db/schema";
import { deletePiece, getOrCreateCategory, getOrCreateTag } from "@/db/queries";
import { TagInput } from "@/components/TagInput";
import { CategoryInput } from "@/components/CategoryInput";

type PieceDetail = {
  id: number;
  imageUri: string;
  categoryName: string;
  tagNames: string[];
};

type LookPreview = {
  id: number;
  name: string | null;
  coverUri: string | null;
};

export default function PieceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const pieceId = Number(id);

  const [piece, setPiece] = useState<PieceDetail | null>(null);
  const [category, setCategory] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [relatedLooks, setRelatedLooks] = useState<LookPreview[]>([]);

  useEffect(() => {
    // Carrega a peça
    db.query.pieces
      .findFirst({
        where: eq(pieces.id, pieceId),
        with: { category: true, pieceTags: { with: { tag: true } } },
      })
      .then((row) => {
        if (!row) return;
        setPiece({
          id: row.id,
          imageUri: row.imageUri,
          categoryName: row.category.name,
          tagNames: row.pieceTags.map((pt) => pt.tag.name),
        });
        setCategory(row.category.name);
        setTags(row.pieceTags.map((pt) => pt.tag.name));
      });

    // Carrega os looks que usam esta peça
    db.query.lookItems
      .findMany({
        where: eq(lookItems.pieceId, pieceId),
        with: { look: true },
      })
      .then((items) => {
        // Evita looks duplicados (caso a mesma peça apareça 2x no look)
        const seen = new Set<number>();
        const uniqueLooks: LookPreview[] = [];
        for (const item of items) {
          if (!seen.has(item.look.id)) {
            seen.add(item.look.id);
            uniqueLooks.push({
              id: item.look.id,
              name: item.look.name,
              coverUri: item.look.coverUri,
            });
          }
        }
        setRelatedLooks(uniqueLooks);
      });
  }, [pieceId]);

  async function handleSave() {
    if (!piece || category.trim().length === 0) return;
    setSaving(true);

    const cat = await getOrCreateCategory(category.trim());
    await db.update(pieces).set({ categoryId: cat.id }).where(eq(pieces.id, pieceId));

    // Reconstrói as tags do zero — mais simples e seguro que fazer diff
    // manual pra um formulário desse tamanho.
    await db.delete(pieceTags).where(eq(pieceTags.pieceId, pieceId));
    for (const tagName of tags) {
      const tag = await getOrCreateTag(tagName);
      await db.insert(pieceTags).values({ pieceId, tagId: tag.id });
    }

    setSaving(false);
    router.back();
  }

  async function handleDelete() {
    await deletePiece(pieceId);
    router.back();
  }

  if (!piece) {
    return (
      <View className="flex-1 items-center justify-center bg-bg-base">
        <ActivityIndicator color={colors.terracotta} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        className="flex-1 bg-bg-base pt-14"
        contentContainerStyle={{ paddingBottom: 60 }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="px-5 pb-4 flex-row items-center gap-4">
          <Pressable onPress={() => router.back()} accessibilityLabel="Voltar" accessibilityRole="button">
            <Feather name="arrow-left" size={22} color={colors.ink} />
          </Pressable>
          <Text className="font-display text-lg text-ink">Detalhe da peça</Text>
        </View>

        <View className="mx-5 rounded-2xl bg-surface h-72 items-center justify-center overflow-hidden">
          <Image source={{ uri: piece.imageUri }} className="w-full h-full" resizeMode="contain" />
        </View>

        <View className="px-5 mt-6">
          <Text className="text-sm text-ink font-medium mb-2">Categoria</Text>
          <View className="mb-5">
            <CategoryInput value={category} onChange={setCategory} />
          </View>

          <Text className="text-sm text-ink font-medium mb-2">Tags</Text>
          <TagInput tags={tags} onChange={setTags} />

          {/* ====== LOOKS COM ESTA PEÇA ====== */}
          {relatedLooks.length > 0 && (
            <View className="mt-8">
              <Text className="text-sm text-ink font-medium mb-3">
                Looks com esta peça ({relatedLooks.length})
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 12 }}
              >
                {relatedLooks.map((look) => (
                  <Pressable
                    key={look.id}
                    onPress={() => router.push(`/looks/${look.id}`)}
                    className="items-center"
                  >
                    <View className="w-28 h-28 rounded-xl bg-hairline overflow-hidden items-center justify-center">
                      {look.coverUri ? (
                        <Image
                          source={{ uri: look.coverUri }}
                          className="w-full h-full"
                          resizeMode="cover"
                        />
                      ) : (
                        <Feather name="image" size={24} color={colors.inkSoft} />
                      )}
                    </View>
                    <Text
                      className="text-xs text-ink-soft mt-1.5 text-center"
                      numberOfLines={1}
                      style={{ maxWidth: 112 }}
                    >
                      {look.name || "Sem nome"}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          <Pressable
            onPress={handleSave}
            disabled={saving || category.trim().length === 0}
            className={`mt-6 w-full py-3.5 rounded-xl items-center ${saving || category.trim().length === 0 ? "bg-hairline" : "bg-terracotta"
              }`}
          >
            {saving ? <ActivityIndicator color="white" /> : <Text className="text-white font-medium text-sm">Salvar alterações</Text>}
          </Pressable>

          <Pressable
            onPress={handleDelete}
            accessibilityLabel="Excluir peça"
            accessibilityRole="button"
            className="mt-3 w-full py-3.5 rounded-xl border border-hairline items-center flex-row justify-center gap-2"
          >
            <Feather name="trash-2" size={14} color={colors.danger} />
            <Text className="text-danger font-medium text-sm">Excluir peça</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
