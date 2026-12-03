import { useState, useEffect } from "react";
import Purchases, { CustomerInfo } from "react-native-purchases";
import { Alert } from "react-native";

export function usePremiumStatus() {
  const [isPremium, setIsPremium] = useState(false);

  useEffect(() => {
    async function checkPremium() {
      try {
        const customerInfo = await Purchases.getCustomerInfo();
        if (typeof customerInfo.entitlements.active["premium"] !== "undefined") {
          setIsPremium(true);
        }
      } catch (e) {
        console.error("Erro ao verificar status premium:", e);
      }
    }
    
    checkPremium();

    const subscription = Purchases.addCustomerInfoUpdateListener((customerInfo: CustomerInfo) => {
      if (typeof customerInfo.entitlements.active["premium"] !== "undefined") {
        setIsPremium(true);
      } else {
        setIsPremium(false);
      }
    });

    return () => {
      Purchases.removeCustomerInfoUpdateListener(subscription);
    };
  }, []);

  return isPremium;
}

export async function getPremiumMock() {
  try {
    const customerInfo = await Purchases.getCustomerInfo();
    return typeof customerInfo.entitlements.active["premium"] !== "undefined";
  } catch (e) {
    return false;
  }
}

export async function setPremiumMock(val: boolean) {
  if (!val) {
    Alert.alert("Aviso", "O app agora está usando o servidor oficial. Para cancelar o Premium de teste, vá nas configurações da sua loja de aplicativos Google/Apple.");
  }
}

// Anúncios temporariamente desabilitados (incompatibilidade com Nova Arquitetura do React Native).
// Quando o pacote react-native-google-mobile-ads lançar suporte oficial,
// basta reinstalar e descomentar a lógica abaixo.
export async function showRewardedAdMock(rewardMessage: string = "Recompensa concedida!"): Promise<boolean> {
  Alert.alert(
    "Em breve!",
    "Os anúncios recompensados estarão disponíveis na próxima atualização do app. Obrigado pela paciência!"
  );
  return false;
}
