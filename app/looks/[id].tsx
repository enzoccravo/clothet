import { useEffect, useState } from "react";
import { View, Text, Image, Pressable, ActivityIndicator, ScrollView, Alert } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import * as MediaLibrary from "expo-media-library";
import { eq } from "drizzle-orm";
import { colors } from "@/theme/tokens";
import { db } from "@/db/client";
import { looks, lookTags } from "@/db/schema";
import { deleteLook, getLookWithItems, getOrCreateTag } from "@/db/queries";
import { TagInput } from "@/components/TagInput";

type LookDetail = {
  id: number;
  name: string | null;
  coverUri: string | null;
  tagNames: string[];
};

export default function LookDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const lookId = Number(id);

  const [look, setLook] = useState<LookDetail | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    getLookWithItems(lookId).then((row) => {
      if (!row) return;
      setLook({
        id: row.id,
        name: row.name,
        coverUri: row.coverUri,
        tagNames: row.lookTags.map((lt) => lt.tag.name),
      });
      setTags(row.lookTags.map((lt) => lt.tag.name));
    });
  }, [lookId]);

  async function handleSaveTags() {
    setSaving(true);
    // Mesma estratégia da peça: reconstrói as tags do zero em vez de
    // fazer diff manual — mais simples e igualmente correto aqui.
    await db.delete(lookTags).where(eq(lookTags.lookId, lookId));
    for (const tagName of tags) {
      const tag = await getOrCreateTag(tagName);
      await db.insert(lookTags).values({ lookId, tagId: tag.id });
    }
    setSaving(false);
  }

  async function handleDelete() {
    await deleteLook(lookId);
    router.back();
  }

  async function handleExport() {
    if (!look?.coverUri) return;
    const { status } = await MediaLibrary.requestPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permissão necessária", "Autorize o acesso à galeria para exportar o look.");
      return;
    }
    setExporting(true);
    try {
      await MediaLibrary.saveToLibraryAsync(look.coverUri);
      Alert.alert("Exportado!", "O look foi salvo na galeria do seu celular.");
    } catch {
      Alert.alert("Ops", "Não foi possível exportar. Tente novamente.");
    } finally {
      setExporting(false);
    }
  }

  if (!look) {
    return (
      <View className="flex-1 items-center justify-center bg-bg-base">
        <ActivityIndicator color={colors.terracotta} />
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-bg-base" contentContainerStyle={{ paddingBottom: 60 }}>
      <View className="relative h-96 bg-hairline">
        {look.coverUri && (
          <Image source={{ uri: look.coverUri }} className="w-full h-full" resizeMode="cover" />
        )}
        <Pressable
          onPress={() => router.back()}
          accessibilityLabel="Voltar"
          accessibilityRole="button"
          className="absolute top-10 left-5 w-9 h-9 rounded-full bg-white/90 items-center justify-center"
        >
          <Feather name="arrow-left" size={16} color={colors.ink} />
        </Pressable>
      </View>

      <View className="px-5 pt-5">
        <Text className="font-display text-xl text-ink mb-1">{look.name ?? "Look sem nome"}</Text>

        <View className="mt-4 mb-2">
          <Text className="text-sm text-ink font-medium mb-2">Tags</Text>
          <TagInput tags={tags} onChange={setTags} />
        </View>

        <Pressable
          onPress={handleSaveTags}
          disabled={saving}
          className="mt-4 w-full py-3 rounded-xl bg-terracotta items-center"
        >
          {saving ? <ActivityIndicator color="white" /> : <Text className="text-white text-sm font-medium">Salvar tags</Text>}
        </Pressable>

        <View className="flex-row gap-3 mt-6">
          <Pressable
            onPress={handleExport}
            disabled={exporting}
            accessibilityLabel="Exportar look para a galeria"
            accessibilityRole="button"
            className="flex-1 py-3 rounded-xl bg-surface border border-hairline items-center flex-row justify-center gap-2"
          >
            {exporting ? (
              <ActivityIndicator color={colors.ink} />
            ) : (
              <>
                <Feather name="download" size={14} color={colors.ink} />
                <Text className="text-ink text-sm font-medium">Exportar</Text>
              </>
            )}
          </Pressable>
          <Pressable
            onPress={handleDelete}
            accessibilityLabel="Excluir look"
            accessibilityRole="button"
            className="w-12 py-3 rounded-xl bg-surface border border-hairline items-center justify-center"
          >
            <Feather name="trash-2" size={14} color={colors.danger} />
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}
