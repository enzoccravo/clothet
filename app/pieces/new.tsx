import { useEffect, useState } from "react";
import { View, Text, Image, Pressable, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system/legacy";
import { colors } from "@/theme/tokens";
import { createPiece } from "@/db/queries";
import { isOnDeviceRemovalSupported, removeBackgroundOnDevice, removeBackgroundCloud } from "@/services/backgroundRemoval";
import { TagInput } from "@/components/TagInput";
import { CategoryInput } from "@/components/CategoryInput";
import { 
  canAddPiece, 
  canRemoveBackground, 
  incrementBackgroundRemoval, 
  grantBonusPiece, 
  grantBonusRemoval,
  PIECES_LIMIT,
  BG_REMOVAL_DAILY_LIMIT
} from "@/services/limitsManager";
import { showRewardedAdMock } from "@/services/monetization";
import { LimitModal } from "@/components/LimitModal";

const REMOVE_BG_API_KEY = "oEa1vhFEs9gcYUqpe8wc8S24";

type Step = "pick" | "processing" | "preview" | "form" | "error";

export default function NewPieceScreen() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("pick");
  const [onDeviceSupported, setOnDeviceSupported] = useState<boolean | null>(null);
  const [finalImageUri, setFinalImageUri] = useState<string | null>(null);
  const [category, setCategory] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("Removendo o fundo...");

  // Monetization States
  const [limitModalVisible, setLimitModalVisible] = useState(false);
  const [limitType, setLimitType] = useState<"pieces" | "removals">("pieces");

  useEffect(() => {
    isOnDeviceRemovalSupported().then(setOnDeviceSupported);
  }, []);

  async function handlePickImage() {
    const hasRemovalLimit = await canRemoveBackground();
    if (!hasRemovalLimit) {
      setLimitType("removals");
      setLimitModalVisible(true);
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.3,
      allowsEditing: true,
    });

    if (result.canceled) return;

    // Em vez de bloquear direto se onDeviceSupported for falso,
    // tentamos usar a nuvem (fallback automático).
    setStep("processing");
    setLoadingMessage(onDeviceSupported === false ? "Removendo o fundo na nuvem..." : "Removendo o fundo..."); 

    try {
      if (onDeviceSupported !== false) {
        console.log("Tentando remoção no dispositivo...");
        const localResult = await removeBackgroundOnDevice(result.assets[0].uri);

        if (localResult.supported && localResult.uri) {
          console.log("Sucesso! Remoção de fundo feita no próprio aparelho.");
          setFinalImageUri(localResult.uri);
          await incrementBackgroundRemoval();
          setStep("preview");
          return;
        }
      }
      
      // Se caiu aqui, é porque não tem suporte local (ou falhou localmente)
      console.log("Recorrendo à remoção de fundo na nuvem (Hugging Face API)...");
      setLoadingMessage("Processando na nuvem (isso pode levar alguns segundos)...");
      
      const cloudUri = await removeBackgroundCloud(result.assets[0].uri, REMOVE_BG_API_KEY);
      
      if (cloudUri) {
        console.log("Sucesso! Remoção de fundo na nuvem.");
        setFinalImageUri(cloudUri);
        await incrementBackgroundRemoval();
        setStep("preview");
      } else {
        throw new Error("Falha na remoção pela nuvem.");
      }
    } catch (error) {
      setStep("error");
    }
  }

  async function handlePickImageWithoutBackground() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.3,
      allowsEditing: true,
    });

    if (result.canceled) return;
    setFinalImageUri(result.assets[0].uri);
    setStep("preview");
  }

  async function handleSave() {
    if (!finalImageUri || category.trim().length === 0) return;
    
    const hasPieceLimit = await canAddPiece();
    if (!hasPieceLimit) {
      setLimitType("pieces");
      setLimitModalVisible(true);
      return;
    }

    setSaving(true);
    await createPiece({
      imageUri: finalImageUri,
      categoryName: category.trim(),
      tagNames: tags,
    });
    setSaving(false);
    router.back();
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View className="flex-1 bg-bg-base pt-14">
        <View className="px-5 pb-4 flex-row items-center gap-4">
          <Pressable onPress={() => router.back()} accessibilityLabel="Fechar" accessibilityRole="button">
            <Feather name="x" size={22} color={colors.ink} />
          </Pressable>
          <Text className="font-display text-lg text-ink">Nova peça</Text>
        </View>

        {/* ETAPA 1 — Selecionar imagem */}
        {step === "pick" && (
          <View className="flex-1 items-center justify-center px-10">
            <Pressable
              onPress={handlePickImage}
              className="w-full py-4 rounded-xl bg-terracotta items-center"
            >
              <Text className="text-white font-medium text-sm">Escolher da galeria</Text>
            </Pressable>
          </View>
        )}

        {/* ETAPA 2 — Processando */}
        {step === "processing" && (
          <View className="flex-1 items-center justify-center px-8">
            <ActivityIndicator color={colors.terracotta} size="large" />
            <Text className="text-ink-soft text-sm mt-4 text-center leading-relaxed">
              {loadingMessage}
            </Text>
          </View>
        )}

        {/* ETAPA 2.5 — Erro */}
        {step === "error" && (
          <View className="flex-1 items-center justify-center px-5">
            <Feather name="alert-triangle" size={48} color={colors.terracotta} style={{ marginBottom: 16 }} />
            <Text className="text-ink font-display text-lg mb-2">Ops! Algo deu errado</Text>
            <Text className="text-ink-soft text-center mb-8 px-4">
              Não conseguimos remover o fundo automaticamente. Caso seu dispositivo não suporte, você pode usar ferramentas externas.
            </Text>

            <View className="w-full gap-3">
              <Pressable
                onPress={() => setStep("pick")}
                className="w-full py-3.5 rounded-xl bg-terracotta items-center"
              >
                <Text className="text-white font-medium text-sm">Tentar outra foto</Text>
              </Pressable>

              <Pressable
                onPress={handlePickImageWithoutBackground}
                className="w-full py-3.5 rounded-xl bg-surface border border-hairline items-center"
              >
                <Text className="text-ink font-medium text-sm">Subir imagem sem fundo</Text>
              </Pressable>

              <Text className="text-center text-xs text-ink-soft mt-3 px-4 leading-relaxed">
                Dica: Você pode usar o site remove.bg no navegador para tirar o fundo e subir a foto pronta aqui.
              </Text>
            </View>
          </View>
        )}

        {/* ETAPA 3 — Preview */}
        {step === "preview" && finalImageUri && (
          <View className="flex-1 px-5">
            <Text className="text-xs text-ink-soft font-medium mb-3">
              ETAPA 2 · Confira o resultado
            </Text>
            <View className="rounded-2xl overflow-hidden bg-hairline h-80 items-center justify-center">
              <Image source={{ uri: finalImageUri }} className="w-full h-full" resizeMode="contain" />
            </View>
            <View className="mt-auto pb-8 flex gap-3">
              <Pressable
                onPress={() => setStep("form")}
                className="w-full py-3.5 rounded-xl bg-terracotta items-center"
              >
                <Text className="text-white font-medium text-sm">Usar essa imagem</Text>
              </Pressable>
              <Pressable
                onPress={() => setStep("pick")}
                className="w-full py-3.5 rounded-xl bg-surface border border-hairline items-center"
              >
                <Text className="text-ink font-medium text-sm">Escolher outra</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* ETAPA 4 — Categoria e tags */}
        {step === "form" && (
          <View className="flex-1 px-5">
            <Text className="text-xs text-ink-soft font-medium mb-3">
              ETAPA 3 · Categorize a peça
            </Text>

            <Text className="text-sm text-ink font-medium mb-2">Categoria</Text>
            <View className="mb-5">
              <CategoryInput value={category} onChange={setCategory} />
            </View>

            <Text className="text-sm text-ink font-medium mb-2">Tags</Text>
            <TagInput tags={tags} onChange={setTags} />

            <Pressable
              onPress={handleSave}
              disabled={saving || category.trim().length === 0}
              className={`mt-auto mb-8 w-full py-3.5 rounded-xl items-center ${saving || category.trim().length === 0 ? "bg-hairline" : "bg-terracotta"
                }`}
            >
              {saving ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-white font-medium text-sm">Salvar peça</Text>
              )}
            </Pressable>
          </View>
        )}
        
        {/* MODAL DE LIMITES E ADS */}
        <LimitModal
          visible={limitModalVisible}
          title={limitType === "pieces" ? "Guarda-roupa Cheio!" : "Limite de Remoções"}
          description={
            limitType === "pieces"
              ? `Você atingiu o limite de ${PIECES_LIMIT} peças gratuitas. Assine o Premium para ter espaço ilimitado, ou assista a um anúncio para liberar mais uma peça.`
              : `Você atingiu o limite de ${BG_REMOVAL_DAILY_LIMIT} remoções diárias. Assine o Premium para remover fundos sem limites, ou assista a um anúncio para liberar mais uma remoção hoje.`
          }
          onClose={() => setLimitModalVisible(false)}
          onWatchAd={async () => {
            const watched = await showRewardedAdMock("Recompensa concedida! Você ganhou +1 uso.");
            if (watched) {
              if (limitType === "pieces") {
                await grantBonusPiece(1);
              } else {
                await grantBonusRemoval(1);
              }
              setLimitModalVisible(false);
            }
          }}
        />
      </View>
    </KeyboardAvoidingView>
  );
}
