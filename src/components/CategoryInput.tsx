import { useEffect, useRef, useState } from "react";
import { View, Text, TextInput, Pressable, Keyboard } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/tokens";
import { searchCategories } from "@/db/queries";

type Props = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

export function CategoryInput({ value, onChange, placeholder = "Buscar ou criar categoria" }: Props) {
  const [draft, setDraft] = useState("");
  const [focused, setFocused] = useState(false);
  const [suggestions, setSuggestions] = useState<{ id: number; name: string }[]>([]);

  useEffect(() => {
    searchCategories(draft).then(setSuggestions);
  }, [draft]);

  function select(name: string) {
    Keyboard.dismiss(); // Força o teclado a fechar
    setDraft("");
    setFocused(false);
    onChange(name.trim());
  }

  // Se já tem valor, mostra como chip confirmado
  if (value) {
    return (
      <View className="flex-row">
        <Pressable
          onPress={() => onChange("")}
          className="flex-row items-center gap-1 px-3 py-1.5 rounded-full bg-terracotta"
        >
          <Text className="text-xs text-white font-medium">{value}</Text>
          <Feather name="x" size={12} color="white" />
        </Pressable>
      </View>
    );
  }

  const exactMatch = suggestions.some((s) => s.name.toLowerCase() === draft.trim().toLowerCase());
  const showDropdown = focused && (suggestions.length > 0 || (draft.trim().length > 0 && !exactMatch));

  return (
    <View>
      <TextInput
        value={draft}
        onChangeText={setDraft}
        onFocus={() => setFocused(true)}
        onBlur={() => setTimeout(() => setFocused(false), 200)}
        placeholder={placeholder}
        placeholderTextColor={colors.inkSoft}
        className="border border-hairline rounded-xl px-4 py-3 text-ink bg-surface"
      />

      {showDropdown && (
        <View className="mt-2 rounded-xl border border-hairline bg-surface overflow-hidden">
          {suggestions.map((s) => (
            <Pressable
              key={s.id}
              onPress={() => select(s.name)}
              className="px-4 py-2.5 border-b border-hairline flex-row items-center gap-2"
            >
              <Feather name="grid" size={12} color={colors.inkSoft} />
              <Text className="text-sm text-ink">{s.name}</Text>
            </Pressable>
          ))}
          {draft.trim().length > 0 && !exactMatch && (
            <Pressable
              onPress={() => select(draft)}
              className="px-4 py-2.5 flex-row items-center gap-2"
            >
              <Feather name="plus" size={12} color={colors.terracotta} />
              <Text className="text-sm text-terracotta font-medium">Criar "{draft.trim()}"</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}
