import { useCallback, useState, useMemo } from "react";
import { View, Text, FlatList, Pressable, Image } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { listPieces, listCategories, listTags } from "@/db/queries";
import { colors } from "@/theme/tokens";
import { FilterBar } from "@/components/FilterBar";

type PieceListItem = Awaited<ReturnType<typeof listPieces>>[number];

// Densidade -> número de colunas. 6 peças na tela = grid "grande" (2 col),
// 15 = grid "denso" (4 col). 9 fica no meio (3 col), igual ao protótipo.
const DENSITY_OPTIONS = [
  { label: "6", columns: 2 },
  { label: "9", columns: 3 },
  { label: "15", columns: 4 },
] as const;

export default function GuardaRoupaScreen() {
  const router = useRouter();
  const [pieces, setPieces] = useState<PieceListItem[]>([]);
  const [columns, setColumns] = useState<number>(3);
  const [refreshKey, setRefreshKey] = useState(0);

  // --- Filtro ---
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  // Todas as categorias e tags do banco (incluindo órfãs)
  const [allCategories, setAllCategories] = useState<{ id: number; name: string }[]>([]);
  const [allTags, setAllTags] = useState<{ id: number; name: string }[]>([]);

  useFocusEffect(
    useCallback(() => {
      listPieces().then(setPieces);
      listCategories().then(setAllCategories);
      listTags().then(setAllTags);
    }, [refreshKey])
  );

  // Peças filtradas
  const filteredPieces = useMemo(() => {
    let result = pieces;
    if (selectedCategory) {
      result = result.filter((p) => p.category?.name === selectedCategory);
    }
    if (selectedTag) {
      result = result.filter((p) =>
        p.pieceTags?.some((pt: any) => pt.tag?.name === selectedTag)
      );
    }
    return result;
  }, [pieces, selectedCategory, selectedTag]);

  function handleDataChanged() {
    setRefreshKey((k) => k + 1);
  }

  return (
    <View className="flex-1 bg-bg-base pt-14">
      <View className="px-5 pb-2 flex-row items-center justify-between">
        <View>
          <Text className="font-display text-2xl text-ink">Guarda-roupa</Text>
        </View>
        <View className="flex-row bg-surface rounded-full p-1 border border-hairline">
          {DENSITY_OPTIONS.map((opt) => (
            <Pressable
              key={opt.label}
              onPress={() => setColumns(opt.columns)}
              accessibilityLabel={`Mostrar ${opt.label} peças por tela`}
              accessibilityRole="button"
              className={`px-3 py-1.5 rounded-full ${
                columns === opt.columns ? "bg-ink" : ""
              }`}
            >
              <Text
                className={`text-xs font-medium ${
                  columns === opt.columns ? "text-white" : "text-ink-soft"
                }`}
              >
                {opt.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Barra de filtro — usa TODAS as categorias/tags do banco */}
      <FilterBar
        categories={allCategories}
        tags={allTags}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        selectedTag={selectedTag}
        onSelectTag={setSelectedTag}
        totalCount={pieces.length}
        filteredCount={filteredPieces.length}
        itemLabel="peça"
        onDataChanged={handleDataChanged}
      />

      {pieces.length === 0 ? (
        <View className="flex-1 items-center justify-center px-10">
          <Feather name="grid" size={32} color={colors.inkSoft} />
          <Text className="text-ink-soft text-center mt-3">
            Nenhuma peça cadastrada ainda. Toque em "+" para adicionar a primeira.
          </Text>
        </View>
      ) : filteredPieces.length === 0 ? (
        <View className="flex-1 items-center justify-center px-10">
          <Feather name="search" size={32} color={colors.inkSoft} />
          <Text className="text-ink-soft text-center mt-3">
            Nenhuma peça encontrada com esse filtro.
          </Text>
        </View>
      ) : (
        <FlatList
          key={columns}
          data={filteredPieces}
          numColumns={columns}
          contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
          columnWrapperStyle={{ gap: 10 }}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push(`/pieces/${item.id}`)}
              className="flex-1 aspect-square mb-2.5 rounded-xl bg-surface shadow-sm items-center justify-center overflow-hidden"
            >
              <Image source={{ uri: item.imageUri }} className="w-full h-full" resizeMode="contain" />
            </Pressable>
          )}
        />
      )}

      <Pressable
        onPress={() => router.push("/pieces/new")}
        accessibilityLabel="Adicionar nova peça"
        accessibilityRole="button"
        className="absolute bottom-24 right-5 w-14 h-14 rounded-full bg-terracotta items-center justify-center shadow-lg"
      >
        <Feather name="plus" size={22} color="white" />
      </Pressable>
    </View>
  );
}
