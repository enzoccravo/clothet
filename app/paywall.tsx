import { View, Text, Pressable, ScrollView, Image } from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/tokens";
import { setPremiumMock, usePremiumStatus } from "@/services/monetization";
import { useState, useEffect } from "react";
import Purchases from "react-native-purchases";
import { ActivityIndicator, TouchableOpacity, Alert } from "react-native";

export default function PaywallScreen() {
  const router = useRouter();
  const isPremium = usePremiumStatus();
  const [loading, setLoading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<"monthly" | "annual" | "lifetime">("annual");

  async function handleSubscribe() {
    setLoading(true);
    try {
      const offerings = await Purchases.getOfferings();
      if (offerings.current && offerings.current.availablePackages.length > 0) {
        // Encontra o pacote no RevenueCat baseado no que o usuário selecionou na tela
        // O RevenueCat tem identificadores padrão para pacotes: "$rc_monthly", "$rc_annual", "$rc_lifetime"
        let packageToBuy;
        if (selectedPlan === "monthly") {
          packageToBuy = offerings.current.monthly;
        } else if (selectedPlan === "annual") {
          packageToBuy = offerings.current.annual;
        } else if (selectedPlan === "lifetime") {
          packageToBuy = offerings.current.lifetime;
        }

        if (!packageToBuy) {
          Alert.alert("Erro", `Plano ${selectedPlan} não configurado.`);
          setLoading(false);
          return;
        }

        // Chama a tela nativa de pagamento do Google/Apple
        const { customerInfo } = await Purchases.purchasePackage(packageToBuy);

        // Verifica se a compra deu o acesso "premium"
        if (typeof customerInfo.entitlements.active["premium"] !== "undefined") {
          Alert.alert("Sucesso!", "Seja bem-vindo(a) ao Clothet Premium!");
        }
      } else {
        Alert.alert(
          "Configuração Pendente",
          "Os produtos ainda não foram configurados."
        );
      }
    } catch (e: any) {
      if (!e.userCancelled) {
        Alert.alert("Erro na compra", e.message);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleRestore() {
    setLoading(true);
    try {
      const customerInfo = await Purchases.restorePurchases();
      if (typeof customerInfo.entitlements.active["premium"] !== "undefined") {
        Alert.alert("Sucesso", "Compras restauradas!");
      } else {
        Alert.alert("Aviso", "Nenhuma assinatura ativa encontrada.");
      }
    } catch (e: any) {
      Alert.alert("Erro", e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View className="flex-1 bg-bg-base pt-14">
      {/* Botão de Fechar */}
      <View className="px-5 pb-2 flex-row justify-between items-center z-10">
        <Pressable onPress={() => router.back()} accessibilityLabel="Fechar" className="w-10 h-10 items-center justify-center bg-surface rounded-full shadow-sm">
          <Feather name="x" size={20} color={colors.ink} />
        </Pressable>
        {!isPremium && (
          <Pressable onPress={handleRestore}>
            <Text className="text-sm font-medium text-ink-soft underline">Restaurar compra</Text>
          </Pressable>
        )}
      </View>

      <ScrollView className="flex-1 px-6 pt-4" contentContainerStyle={{ paddingBottom: 60 }}>

        {/* Header Visual */}
        <View className="items-center mb-8 mt-4">
          <View className="w-20 h-20 bg-blush rounded-full items-center justify-center mb-4 shadow-sm">
            <Feather name="star" size={32} color={colors.terracotta} />
          </View>
          <Text className="font-display text-3xl text-ink text-center mb-2">
            Clothet <Text className="text-terracotta">Premium</Text>
          </Text>
          <Text className="text-ink-soft text-center text-sm leading-relaxed px-4">
            Liberte todo o potencial do app. Sem limites e sem interrupções.
          </Text>
        </View>

        {isPremium ? (
          <View className="bg-sage/10 border border-sage/20 rounded-2xl p-6 items-center mb-8">
            <Feather name="check-circle" size={48} color={colors.sage} style={{ marginBottom: 16 }} />
            <Text className="font-display text-xl text-ink mb-2">Você é Premium!</Text>
            <Text className="text-ink-soft text-center text-sm mb-6">
              Aproveite o app sem nenhum limite.
            </Text>

            <Pressable
              onPress={async () => await setPremiumMock(false)}
              className="py-3 px-6 rounded-xl border border-terracotta bg-white"
            >
              <Text className="text-terracotta font-medium text-sm">Remover Premium</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {/* Benefícios */}
            <View className="bg-surface rounded-3xl p-5 shadow-sm mb-8">
              <View className="flex-row items-start gap-4 mb-5">
                <View className="w-10 h-10 rounded-full bg-blush items-center justify-center mt-1">
                  <Feather name="infinity" size={18} color={colors.terracotta} />
                </View>
                <View className="flex-1">
                  <Text className="text-base font-semibold text-ink mb-1">Guarda-roupa Ilimitado</Text>
                  <Text className="text-xs text-ink-soft leading-relaxed">
                    Adicione quantas peças quiser, sem restrição (Plano grátis: 70 peças).
                  </Text>
                </View>
              </View>

              <View className="flex-row items-start gap-4 mb-5">
                <View className="w-10 h-10 rounded-full bg-blush items-center justify-center mt-1">
                  <Feather name="image" size={18} color={colors.terracotta} />
                </View>
                <View className="flex-1">
                  <Text className="text-base font-semibold text-ink mb-1">Remoção de Fundo Ilimitada</Text>
                  <Text className="text-xs text-ink-soft leading-relaxed">
                    Remova o fundo de quantas roupas precisar (Plano grátis: 20/dia).
                  </Text>
                </View>
              </View>

              <View className="flex-row items-start gap-4">
                <View className="w-10 h-10 rounded-full bg-blush items-center justify-center mt-1">
                  <Feather name="shield-off" size={18} color={colors.terracotta} />
                </View>
                <View className="flex-1">
                  <Text className="text-base font-semibold text-ink mb-1">Sem Anúncios</Text>
                  <Text className="text-xs text-ink-soft leading-relaxed">
                    Experiência fluida e ininterrupta, sem vídeos promocionais.
                  </Text>
                </View>
              </View>
            </View>

            {/* Seleção de Planos */}
            <View className="mb-8 gap-3">
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setSelectedPlan("monthly")}
                className={`p-4 rounded-2xl border-2 flex-row items-center justify-between ${selectedPlan === "monthly" ? "border-terracotta bg-blush/20" : "border-hairline bg-surface"
                  }`}
              >
                <View>
                  <Text className={`font-semibold text-base ${selectedPlan === "monthly" ? "text-terracotta" : "text-ink"}`}>Mensal</Text>
                  <Text className="text-sm text-ink-soft mt-0.5">Pagamento recorrente</Text>
                </View>
                <Text className={`font-bold text-lg ${selectedPlan === "monthly" ? "text-terracotta" : "text-ink"}`}>
                  R$ 9,90<Text className="text-sm font-normal">/mês</Text>
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setSelectedPlan("annual")}
                className={`p-4 rounded-2xl border-2 flex-row items-center justify-between relative ${selectedPlan === "annual" ? "border-terracotta bg-blush/20" : "border-hairline bg-surface"
                  }`}
              >
                <View className="absolute -top-3 left-4 bg-terracotta px-2 py-0.5 rounded-full z-10">
                  <Text className="text-white text-[10px] font-bold tracking-wider">MAIS POPULAR (-30%)</Text>
                </View>
                <View>
                  <Text className={`font-semibold text-base ${selectedPlan === "annual" ? "text-terracotta" : "text-ink"}`}>Anual</Text>
                  <Text className="text-sm text-ink-soft mt-0.5">R$ 6,66 / mês</Text>
                </View>
                <View className="items-end">
                  <Text className="text-xs text-ink-soft line-through mb-0.5">R$ 118,80</Text>
                  <Text className={`font-bold text-lg ${selectedPlan === "annual" ? "text-terracotta" : "text-ink"}`}>
                    R$ 79,90<Text className="text-sm font-normal">/ano</Text>
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setSelectedPlan("lifetime")}
                className={`p-4 rounded-2xl border-2 flex-row items-center justify-between ${selectedPlan === "lifetime" ? "border-terracotta bg-blush/20" : "border-hairline bg-surface"
                  }`}
              >
                <View>
                  <Text className={`font-semibold text-base ${selectedPlan === "lifetime" ? "text-terracotta" : "text-ink"}`}>Vitalício</Text>
                  <Text className="text-sm text-ink-soft mt-0.5">Pague uma vez, use para sempre</Text>
                </View>
                <Text className={`font-bold text-lg ${selectedPlan === "lifetime" ? "text-terracotta" : "text-ink"}`}>
                  R$ 199,90
                </Text>
              </TouchableOpacity>
            </View>

            {/* CTA */}
            <Pressable
              onPress={handleSubscribe}
              disabled={loading}
              className="w-full py-4 rounded-xl bg-ink items-center justify-center shadow-lg"
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-white font-medium text-base">Continuar com {selectedPlan === "monthly" ? "Mensal" : selectedPlan === "annual" ? "Anual" : "Vitalício"}</Text>
              )}
            </Pressable>

            <Text className="text-center text-[10px] text-ink-soft mt-4 px-6 leading-relaxed">
              Assinatura renovada automaticamente. Cancele quando quiser nas configurações da sua conta de testes.
            </Text>
          </>
        )}
      </ScrollView>
    </View>
  );
}
