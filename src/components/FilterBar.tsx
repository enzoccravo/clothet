import { useState, useMemo } from "react";
import { View, Text, Pressable, ScrollView, TextInput, Alert } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/tokens";
import {
  renameCategory,
  deleteCategory,
  renameTag,
  deleteTag,
  listCategories,
} from "@/db/queries";

// ---- Types ----

type CategoryItem = { id: number; name: string };
type TagItem = { id: number; name: string };

type FilterBarProps = {
  /** All categories available (extracted from data). */
  categories: CategoryItem[];
  /** All tags available (extracted from data). */
  tags: TagItem[];
  /** Currently selected category name (null = none). */
  selectedCategory: string | null;
  onSelectCategory: (name: string | null) => void;
  /** Currently selected tag name (null = none). */
  selectedTag: string | null;
  onSelectTag: (name: string | null) => void;
  /** Total items before filtering. */
  totalCount: number;
  /** Filtered items count. */
  filteredCount: number;
  /** Label for items: "peça" / "look". */
  itemLabel?: string;
  /** Hide categories row (e.g. Looks only have tags). */
  hideCategories?: boolean;
  /** Compact mode for canvas drawer (no search, smaller padding). */
  compact?: boolean;
  /** Called after a rename/delete so the parent can reload data. */
  onDataChanged?: () => void;
};

export function FilterBar({
  categories: categoryList,
  tags: tagList,
  selectedCategory,
  onSelectCategory,
  selectedTag,
  onSelectTag,
  totalCount,
  filteredCount,
  itemLabel = "peça",
  hideCategories = false,
  compact = false,
  onDataChanged,
}: FilterBarProps) {
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const hasActiveFilter = selectedCategory !== null || selectedTag !== null;

  // Filter chips by search query
  const visibleCategories = useMemo(() => {
    if (!searchQuery.trim()) return categoryList;
    const q = searchQuery.trim().toLowerCase();
    return categoryList.filter((c) => c.name.toLowerCase().includes(q));
  }, [categoryList, searchQuery]);

  const visibleTags = useMemo(() => {
    if (!searchQuery.trim()) return tagList;
    const q = searchQuery.trim().toLowerCase();
    return tagList.filter((t) => t.name.toLowerCase().includes(q));
  }, [tagList, searchQuery]);

  function clearFilters() {
    onSelectCategory(null);
    onSelectTag(null);
    setSearchQuery("");
  }

  // ---- Long-press handlers ----

  function handleLongPressCategory(cat: CategoryItem) {
    Alert.alert(cat.name, "O que deseja fazer?", [
      {
        text: "Renomear",
        onPress: () => {
          Alert.prompt(
            "Renomear categoria",
            `Nome atual: ${cat.name}`,
            async (newName) => {
              if (!newName || newName.trim().length === 0 || newName.trim() === cat.name) return;
              await renameCategory(cat.id, newName.trim());
              if (selectedCategory === cat.name) onSelectCategory(newName.trim());
              onDataChanged?.();
            },
            "plain-text",
            cat.name
          );
        },
      },
      {
        text: "Excluir",
        style: "destructive",
        onPress: async () => {
          const result = await deleteCategory(cat.id);
          if (!result.deleted) {
            Alert.alert(
              "Não é possível excluir",
              `${result.count} peça${result.count !== 1 ? "s" : ""} ainda usa${result.count === 1 ? "" : "m"} essa categoria. Reclassifique-as primeiro.`
            );
          } else {
            if (selectedCategory === cat.name) onSelectCategory(null);
            onDataChanged?.();
          }
        },
      },
      { text: "Cancelar", style: "cancel" },
    ]);
  }

  function handleLongPressTag(tag: TagItem) {
    Alert.alert(tag.name, "O que deseja fazer?", [
      {
        text: "Renomear",
        onPress: () => {
          Alert.prompt(
            "Renomear tag",
            `Nome atual: ${tag.name}`,
            async (newName) => {
              if (!newName || newName.trim().length === 0 || newName.trim() === tag.name) return;
              await renameTag(tag.id, newName.trim());
              if (selectedTag === tag.name) onSelectTag(newName.trim());
              onDataChanged?.();
            },
            "plain-text",
            tag.name
          );
        },
      },
      {
        text: "Excluir",
        style: "destructive",
        onPress: async () => {
          await deleteTag(tag.id);
          if (selectedTag === tag.name) onSelectTag(null);
          onDataChanged?.();
        },
      },
      { text: "Cancelar", style: "cancel" },
    ]);
  }

  // ---- Plural helper ----
  const plural = (n: number) => `${n} ${itemLabel}${n !== 1 ? "s" : ""}`;

  return (
    <View>
      {/* Header: count + filter button */}
      <View className={`flex-row items-center justify-between ${compact ? "px-4 mb-2" : "px-5 mb-3"}`}>
        <Text className="text-xs text-ink-soft font-medium">
          {hasActiveFilter ? plural(filteredCount) : plural(totalCount)}
        </Text>
        <View className="flex-row items-center gap-2">
          {hasActiveFilter && (
            <Pressable
              onPress={clearFilters}
              accessibilityLabel="Limpar filtros"
              accessibilityRole="button"
              className="px-2.5 py-1 rounded-full bg-danger/10"
            >
              <Text className="text-xs text-danger font-medium">Limpar</Text>
            </Pressable>
          )}
          <Pressable
            onPress={() => setShowFilters(!showFilters)}
            accessibilityLabel="Alternar filtros"
            accessibilityRole="button"
            className={`flex-row items-center gap-1 px-2.5 py-1 rounded-full border ${
              hasActiveFilter ? "bg-terracotta border-terracotta" : "bg-bg-base border-hairline"
            }`}
          >
            <Feather name="filter" size={12} color={hasActiveFilter ? "white" : colors.ink} />
            <Text className={`text-xs font-medium ${hasActiveFilter ? "text-white" : "text-ink"}`}>
              Filtrar
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Expandable filter panel */}
      {showFilters && (
        <View className={compact ? "px-4 mb-2" : "px-5 mb-3"}>
          {/* Search input (hidden in compact/canvas mode) */}
          {!compact && (
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Buscar categoria ou tag..."
              placeholderTextColor={colors.inkSoft}
              className="border border-hairline rounded-xl px-4 py-2.5 text-ink bg-surface text-xs mb-3"
            />
          )}

          {/* Category chips */}
          {!hideCategories && visibleCategories.length > 0 && (
            <View className="mb-2">
              <Text className="text-xs text-ink-soft font-medium mb-1.5">Categoria</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6 }}
              >
                {visibleCategories.map((cat) => (
                  <Pressable
                    key={cat.id}
                    onPress={() => onSelectCategory(selectedCategory === cat.name ? null : cat.name)}
                    onLongPress={() => handleLongPressCategory(cat)}
                    accessibilityLabel={`Filtrar por categoria ${cat.name}`}
                    accessibilityRole="button"
                    className={`px-3 py-1.5 rounded-full border ${
                      selectedCategory === cat.name
                        ? "bg-terracotta border-terracotta"
                        : "bg-bg-base border-hairline"
                    }`}
                  >
                    <Text
                      className={`text-xs font-medium ${
                        selectedCategory === cat.name ? "text-white" : "text-ink"
                      }`}
                    >
                      {cat.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Tag chips */}
          {visibleTags.length > 0 && (
            <View>
              <Text className="text-xs text-ink-soft font-medium mb-1.5">Tags</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6 }}
              >
                {visibleTags.map((tag) => (
                  <Pressable
                    key={tag.id}
                    onPress={() => onSelectTag(selectedTag === tag.name ? null : tag.name)}
                    onLongPress={() => handleLongPressTag(tag)}
                    accessibilityLabel={`Filtrar por tag ${tag.name}`}
                    accessibilityRole="button"
                    className={`px-3 py-1.5 rounded-full border ${
                      selectedTag === tag.name
                        ? "bg-sage border-sage"
                        : "bg-bg-base border-hairline"
                    }`}
                  >
                    <Text
                      className={`text-xs font-medium ${
                        selectedTag === tag.name ? "text-white" : "text-ink"
                      }`}
                    >
                      {tag.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          {/* No results hint */}
          {searchQuery.trim().length > 0 && visibleCategories.length === 0 && visibleTags.length === 0 && (
            <Text className="text-xs text-ink-soft text-center py-2">
              Nenhuma categoria ou tag encontrada para "{searchQuery.trim()}"
            </Text>
          )}
        </View>
      )}
    </View>
  );
}
