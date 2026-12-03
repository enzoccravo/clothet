import { View, Text, Pressable, ActivityIndicator, Modal } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/tokens";
import { useState } from "react";
import { useRouter } from "expo-router";

type Props = {
  visible: boolean;
  title: string;
  description: string;
  onWatchAd: () => Promise<void>;
  onClose: () => void;
};

export function LimitModal({ visible, title, description, onWatchAd, onClose }: Props) {
  const router = useRouter();
  const [watching, setWatching] = useState(false);

  async function handleWatchAd() {
    setWatching(true);
    await onWatchAd();
    setWatching(false);
  }

  function handleGoPremium() {
    onClose();
    router.push("/paywall");
  }

  if (!visible) return null;

  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onClose}>
      <View className="flex-1 bg-ink/40 justify-center px-6">
        <View className="bg-surface rounded-3xl p-6 shadow-sm overflow-hidden">
          {/* Header Icon */}
          <View className="w-12 h-12 bg-blush rounded-full items-center justify-center mb-4">
            <Feather name="lock" size={24} color={colors.terracotta} />
          </View>
          
          <Text className="font-display text-xl text-ink mb-2">{title}</Text>
          <Text className="text-ink-soft text-sm leading-relaxed mb-6">
            {description}
          </Text>

          <View className="gap-3">
            <Pressable
              onPress={handleGoPremium}
              className="w-full py-3.5 rounded-xl bg-terracotta items-center flex-row justify-center gap-2"
            >
              <Feather name="star" size={16} color="white" />
              <Text className="text-white font-medium text-sm">Seja Premium (Ilimitado)</Text>
            </Pressable>

            <Pressable
              onPress={handleWatchAd}
              disabled={watching}
              className="w-full py-3.5 rounded-xl border border-hairline bg-bg-base items-center flex-row justify-center gap-2"
            >
              {watching ? (
                <ActivityIndicator size="small" color={colors.ink} />
              ) : (
                <>
                  <Feather name="play-circle" size={16} color={colors.ink} />
                  <Text className="text-ink font-medium text-sm">Assistir anúncio para liberar 1</Text>
                </>
              )}
            </Pressable>

            <Pressable
              onPress={onClose}
              disabled={watching}
              className="w-full py-3 items-center mt-1"
            >
              <Text className="text-ink-soft font-medium text-sm">Agora não</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
