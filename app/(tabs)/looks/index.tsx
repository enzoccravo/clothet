import { useCallback, useState, useMemo } from "react";
import { View, Text, FlatList, Pressable, Image } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { listLooks, listTags } from "@/db/queries";
import { colors } from "@/theme/tokens";
import { FilterBar } from "@/components/FilterBar";

type LookListItem = Awaited<ReturnType<typeof listLooks>>[number];

export default function LooksScreen() {
  const router = useRouter();
  const [looks, setLooks] = useState<LookListItem[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  // --- Filtro ---
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  // Todas as tags do banco (incluindo órfãs)
  const [allTags, setAllTags] = useState<{ id: number; name: string }[]>([]);

  // Recarrega sempre que a tela ganha foco (ex: voltando do canvas após salvar)
  useFocusEffect(
    useCallback(() => {
      listLooks().then(setLooks);
      listTags().then(setAllTags);
    }, [refreshKey])
  );

  // Looks filtrados
  const filteredLooks = useMemo(() => {
    if (!selectedTag) return looks;
    return looks.filter((l) =>
      l.lookTags?.some((lt: any) => lt.tag?.name === selectedTag)
    );
  }, [looks, selectedTag]);

  function handleDataChanged() {
    setRefreshKey((k) => k + 1);
  }

  return (
    <View className="flex-1 bg-bg-base pt-14">
      <View className="px-5 pb-2">
        <Text className="font-display text-2xl text-ink">Looks</Text>
      </View>

      {/* Barra de filtro (sem categorias — looks só têm tags) */}
      <FilterBar
        categories={[]}
        tags={allTags}
        selectedCategory={null}
        onSelectCategory={() => { }}
        selectedTag={selectedTag}
        onSelectTag={setSelectedTag}
        totalCount={looks.length}
        filteredCount={filteredLooks.length}
        itemLabel="look"
        hideCategories
        onDataChanged={handleDataChanged}
      />

      {looks.length === 0 ? (
        <View className="flex-1 items-center justify-center px-10">
          <Feather name="image" size={32} color={colors.inkSoft} />
          <Text className="text-ink-soft text-center mt-3">
            Nenhum look salvo ainda. Toque em "+" para montar o primeiro.
          </Text>
        </View>
      ) : filteredLooks.length === 0 ? (
        <View className="flex-1 items-center justify-center px-10">
          <Feather name="search" size={32} color={colors.inkSoft} />
          <Text className="text-ink-soft text-center mt-3">
            Nenhum look encontrado com esse filtro.
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredLooks}
          numColumns={2}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120 }}
          columnWrapperStyle={{ gap: 12 }}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push(`/looks/${item.id}`)}
              className="flex-1 mb-3 rounded-2xl bg-surface overflow-hidden shadow-sm"
            >
              <Image
                source={{ uri: item.coverUri ?? undefined }}
                className="w-full h-44 bg-hairline"
                resizeMode="cover"
              />
              <View className="p-2.5">
                <Text className="text-xs font-medium text-ink">
                  {item.name ?? "Look sem nome"}
                </Text>
                <View className="flex-row gap-1 mt-1.5 flex-wrap">
                  {item.lookTags.map(({ tag }) => (
                    <View key={tag.id} className="px-2 py-0.5 rounded-full bg-blush">
                      <Text className="text-[10px] text-ink font-medium">{tag.name}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </Pressable>
          )}
        />
      )}

      <Pressable
        onPress={() => router.push("/canvas/new")}
        accessibilityLabel="Criar novo look"
        accessibilityRole="button"
        className="absolute bottom-24 right-5 w-14 h-14 rounded-full bg-terracotta items-center justify-center shadow-lg"
      >
        <Feather name="plus" size={22} color="white" />
      </Pressable>
    </View>
  );
}
