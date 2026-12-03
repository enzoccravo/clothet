import { useEffect, useState } from "react";
import { View, Text, TextInput, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/tokens";
import { searchTags } from "@/db/queries";

type Props = {
  tags: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
};

export function TagInput({ tags, onChange, placeholder = "Buscar ou criar tag" }: Props) {
  const [draft, setDraft] = useState("");
  const [focused, setFocused] = useState(false);
  const [suggestions, setSuggestions] = useState<{ id: number; name: string }[]>([]);

  // Busca sempre roda, com draft vazio ou não — é isso que faz a lista
  // completa aparecer assim que o campo ganha foco, antes de digitar.
  useEffect(() => {
    let cancelled = false;
    searchTags(draft).then((results) => {
      if (!cancelled) setSuggestions(results.filter((r) => !tags.includes(r.name)));
    });
    return () => {
      cancelled = true;
    };
  }, [draft, tags]);

  function addTag(name: string) {
    const clean = name.trim();
    if (clean.length === 0) return;
    if (!tags.includes(clean)) onChange([...tags, clean]);
    setDraft("");
  }

  function removeTag(tag: string) {
    onChange(tags.filter((t) => t !== tag));
  }

  const exactMatch = suggestions.some((s) => s.name.toLowerCase() === draft.trim().toLowerCase());
  const showDropdown = focused && (suggestions.length > 0 || (draft.trim().length > 0 && !exactMatch));

  return (
    <View>
      <View className="flex-row flex-wrap gap-2 mb-2">
        {tags.map((tag) => (
          <Pressable
            key={tag}
            onPress={() => removeTag(tag)}
            className="flex-row items-center gap-1 px-3 py-1.5 rounded-full bg-blush"
          >
            <Text className="text-xs text-ink font-medium">{tag}</Text>
            <Feather name="x" size={12} color={colors.ink} />
          </Pressable>
        ))}
      </View>

      <TextInput
        value={draft}
        onChangeText={setDraft}
        onFocus={() => setFocused(true)}
        onBlur={() => setTimeout(() => setFocused(false), 150)} // dá tempo do toque na sugestão registrar antes de esconder
        onSubmitEditing={() => addTag(draft)}
        placeholder={placeholder}
        placeholderTextColor={colors.inkSoft}
        returnKeyType="done"
        className="border border-hairline rounded-xl px-4 py-3 text-ink bg-surface"
      />

      {showDropdown && (
        <View className="mt-2 rounded-xl border border-hairline bg-surface overflow-hidden">
          {suggestions.map((s) => (
            <Pressable
              key={s.id}
              onPress={() => addTag(s.name)}
              className="px-4 py-2.5 border-b border-hairline flex-row items-center gap-2"
            >
              <Feather name="tag" size={12} color={colors.inkSoft} />
              <Text className="text-sm text-ink">{s.name}</Text>
            </Pressable>
          ))}
          {draft.trim().length > 0 && !exactMatch && (
            <Pressable onPress={() => addTag(draft)} className="px-4 py-2.5 flex-row items-center gap-2">
              <Feather name="plus" size={12} color={colors.terracotta} />
              <Text className="text-sm text-terracotta font-medium">Criar "{draft.trim()}"</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}
