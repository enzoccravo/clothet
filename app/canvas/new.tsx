import { useEffect, useRef, useState, useMemo } from "react";
import { View, Text, Pressable, Image, ScrollView, TextInput, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { captureRef } from "react-native-view-shot";
import * as FileSystem from "expo-file-system";
import { colors } from "@/theme/tokens";
import { listPieces, saveLook } from "@/db/queries";
import { DraggablePiece, type PieceTransform } from "@/components/DraggablePiece";
import { TagInput } from "@/components/TagInput";
import { FilterBar } from "@/components/FilterBar";

type InventoryPiece = Awaited<ReturnType<typeof listPieces>>[number];

type CanvasItem = {
  key: string;
  pieceId: number;
  imageUri: string;
  transform: PieceTransform;
  zIndex: number;
};

export default function NewLookCanvasScreen() {
  const router = useRouter();
  const canvasRef = useRef<View>(null);
  const zCounter = useRef(1);

  const [inventory, setInventory] = useState<InventoryPiece[]>([]);
  const [canvasItems, setCanvasItems] = useState<CanvasItem[]>([]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [lookName, setLookName] = useState("");
  const [lookTags, setLookTags] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // --- Filtro ---
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  useEffect(() => {
    listPieces().then(setInventory);
  }, [refreshKey]);

  // Extrair categorias e tags únicas do inventário
  const availableCategories = useMemo(() => {
    const map = new Map<string, { id: number; name: string }>();
    inventory.forEach((p) => {
      if (p.category?.name && p.category?.id) {
        map.set(p.category.name, { id: p.category.id, name: p.category.name });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [inventory]);

  const availableTags = useMemo(() => {
    const map = new Map<string, { id: number; name: string }>();
    inventory.forEach((p) => {
      p.pieceTags?.forEach((pt: any) => {
        if (pt.tag?.name && pt.tag?.id) {
          map.set(pt.tag.name, { id: pt.tag.id, name: pt.tag.name });
        }
      });
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [inventory]);

  // Peças filtradas
  const filteredInventory = useMemo(() => {
    let result = inventory;
    if (selectedCategory) {
      result = result.filter((p) => p.category?.name === selectedCategory);
    }
    if (selectedTag) {
      result = result.filter((p) =>
        p.pieceTags?.some((pt: any) => pt.tag?.name === selectedTag)
      );
    }
    return result;
  }, [inventory, selectedCategory, selectedTag]);

  function addPieceToCanvas(piece: InventoryPiece) {
    const key = `${piece.id}-${Date.now()}`;
    zCounter.current += 1;
    setCanvasItems((prev) => [
      ...prev,
      {
        key,
        pieceId: piece.id,
        imageUri: piece.imageUri,
        transform: { x: 100, y: 150, scale: 1, rotation: 0 },
        zIndex: zCounter.current,
      },
    ]);
    setSelectedKey(key);
  }

  function updateTransform(key: string, transform: PieceTransform) {
    setCanvasItems((prev) => prev.map((item) => (item.key === key ? { ...item, transform } : item)));
  }

  function bringToFront(key: string) {
    zCounter.current += 1;
    const z = zCounter.current;
    setCanvasItems((prev) => prev.map((item) => (item.key === key ? { ...item, zIndex: z } : item)));
  }

  function sendToBack(key: string) {
    zCounter.current += 1;
    const z = -zCounter.current;
    setCanvasItems((prev) => prev.map((item) => (item.key === key ? { ...item, zIndex: z } : item)));
  }

  function removeFromCanvas(key: string) {
    setCanvasItems((prev) => prev.filter((item) => item.key !== key));
    if (selectedKey === key) setSelectedKey(null);
  }

  async function handleOpenSaveModal() {
    if (canvasItems.length === 0) return;
    setSelectedKey(null);
    await new Promise((resolve) => setTimeout(resolve, 50));
    const uri = await captureRef(canvasRef, { format: "png", quality: 0.9 });
    setCapturedUri(uri);
    setShowSaveModal(true);
  }

  async function handleConfirmSave() {
    if (!capturedUri) return;
    setSaving(true);

    const permanentUri = `${FileSystem.documentDirectory}looks/${Date.now()}.png`;
    await FileSystem.makeDirectoryAsync(`${FileSystem.documentDirectory}looks`, {
      intermediates: true,
    }).catch(() => { });
    await FileSystem.copyAsync({ from: capturedUri, to: permanentUri });

    await saveLook({
      name: lookName.trim() || undefined,
      coverUri: permanentUri,
      tagNames: lookTags,
      items: canvasItems.map((item) => ({
        pieceId: item.pieceId,
        posX: item.transform.x,
        posY: item.transform.y,
        scale: item.transform.scale,
        rotation: item.transform.rotation,
        zIndex: item.zIndex,
      })),
    });

    setSaving(false);
    router.replace("/looks");
  }

  const selectedItem = canvasItems.find((item) => item.key === selectedKey);

  return (
    <View className="flex-1 bg-bg-base pt-14">
      <View className="px-5 pb-3 flex-row items-center justify-between">
        <Pressable onPress={() => router.back()} accessibilityLabel="Fechar sem salvar" accessibilityRole="button">
          <Feather name="x" size={22} color={colors.ink} />
        </Pressable>
        <Text className="font-display text-sm text-ink-soft">Novo look</Text>
        <Pressable
          onPress={handleOpenSaveModal}
          disabled={canvasItems.length === 0}
          accessibilityLabel="Salvar look"
          accessibilityRole="button"
          className={`px-4 py-1.5 rounded-full ${canvasItems.length === 0 ? "bg-hairline" : "bg-terracotta"}`}
        >
          <Text className="text-white text-xs font-semibold">Salvar</Text>
        </Pressable>
      </View>

      {/* Área do canvas */}
      <View
        ref={canvasRef}
        collapsable={false}
        className="mx-4 mt-1 rounded-2xl bg-[#F1ECE4] border border-hairline overflow-hidden"
        style={{ flex: 1 }}
      >
        <Pressable style={{ flex: 1 }} onPress={() => setSelectedKey(null)}>
          {canvasItems.map((item) => (
            <DraggablePiece
              key={item.key}
              imageUri={item.imageUri}
              initial={item.transform}
              zIndex={item.zIndex}
              selected={item.key === selectedKey}
              onSelect={() => setSelectedKey(item.key)}
              onTransformEnd={(t) => updateTransform(item.key, t)}
            />
          ))}
        </Pressable>

        {selectedItem && (
          <View className="absolute top-3 right-3 bg-ink rounded-full flex-row gap-4 px-3 py-2">
            <Pressable onPress={() => bringToFront(selectedItem.key)} accessibilityLabel="Trazer peça para frente" accessibilityRole="button">
              <Feather name="chevrons-up" size={16} color="white" />
            </Pressable>
            <Pressable onPress={() => sendToBack(selectedItem.key)} accessibilityLabel="Enviar peça para trás" accessibilityRole="button">
              <Feather name="chevrons-down" size={16} color="white" />
            </Pressable>
            <Pressable onPress={() => removeFromCanvas(selectedItem.key)} accessibilityLabel="Remover peça do look" accessibilityRole="button">
              <Feather name="trash-2" size={16} color="white" />
            </Pressable>
          </View>
        )}
      </View>

      {/* Drawer inferior com o inventário + filtros */}
      <View className="bg-surface border-t border-hairline rounded-t-3xl mt-2 pt-3 pb-8" style={{ minHeight: 150 }}>
        <View className="w-10 h-1 bg-hairline rounded-full self-center mb-2" />

        <FilterBar
          categories={availableCategories}
          tags={availableTags}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          selectedTag={selectedTag}
          onSelectTag={setSelectedTag}
          totalCount={inventory.length}
          filteredCount={filteredInventory.length}
          itemLabel="peça"
          compact
          onDataChanged={() => setRefreshKey((k) => k + 1)}
        />

        {/* Lista de peças */}
        {inventory.length === 0 ? (
          <View className="flex-1 items-center justify-center px-6" style={{ minHeight: 60 }}>
            <Text className="text-ink-soft text-xs text-center">
              Cadastre peças no Guarda-roupa antes de montar um look.
            </Text>
          </View>
        ) : filteredInventory.length === 0 ? (
          <View className="flex-1 items-center justify-center px-6" style={{ minHeight: 60 }}>
            <Text className="text-ink-soft text-xs text-center">
              Nenhuma peça encontrada com esse filtro.
            </Text>
          </View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
            {filteredInventory.map((piece) => (
              <Pressable
                key={piece.id}
                onPress={() => addPieceToCanvas(piece)}
                accessibilityLabel={`Adicionar peça ao look`}
                accessibilityRole="button"
                className="w-20 h-20 rounded-xl bg-bg-base border border-hairline items-center justify-center"
              >
                <Image source={{ uri: piece.imageUri }} className="w-full h-full" resizeMode="contain" />
              </Pressable>
            ))}
          </ScrollView>
        )}
      </View>

      {/* Modal de salvar (nome + tags) */}
      {showSaveModal && (
        <View className="absolute inset-0 bg-ink/40 items-center justify-center px-6">
          <View className="w-full bg-surface rounded-2xl p-5">
            <Text className="font-display text-lg text-ink mb-4">Salvar look</Text>

            {capturedUri && (
              <Image
                source={{ uri: capturedUri }}
                className="w-full h-40 rounded-xl bg-hairline mb-4"
                resizeMode="cover"
              />
            )}

            <TextInput
              value={lookName}
              onChangeText={setLookName}
              placeholder="Nome do look (opcional)"
              placeholderTextColor={colors.inkSoft}
              className="border border-hairline rounded-xl px-4 py-3 text-ink bg-bg-base mb-4"
            />

            <Text className="text-sm text-ink font-medium mb-2">Tags</Text>
            <TagInput tags={lookTags} onChange={setLookTags} />

            <View className="flex-row gap-3 mt-5">
              <Pressable
                onPress={() => setShowSaveModal(false)}
                className="flex-1 py-3 rounded-xl border border-hairline items-center"
              >
                <Text className="text-ink text-sm font-medium">Cancelar</Text>
              </Pressable>
              <Pressable
                onPress={handleConfirmSave}
                disabled={saving}
                className="flex-1 py-3 rounded-xl bg-terracotta items-center"
              >
                {saving ? <ActivityIndicator color="white" /> : <Text className="text-white text-sm font-medium">Confirmar</Text>}
              </Pressable>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}
