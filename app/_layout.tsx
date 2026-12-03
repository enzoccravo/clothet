import "../global.css";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useMigrations } from "drizzle-orm/expo-sqlite/migrator";
import { openDatabaseSync } from "expo-sqlite";
import { drizzle } from "drizzle-orm/expo-sqlite";
import { ActivityIndicator, View, Text } from "react-native";
import migrations from "../drizzle/migrations";

import { useEffect } from "react";
import { Platform } from "react-native";
import Purchases from "react-native-purchases";

const sqlite = openDatabaseSync("clothet.db");
const migrationDb = drizzle(sqlite);

export default function RootLayout() {
  const { success, error } = useMigrations(migrationDb, migrations);

  useEffect(() => {
    // Inicializa RevenueCat (silencia erro de chave de teste em builds de produção)
    try {
      Purchases.setLogLevel(__DEV__ ? Purchases.LOG_LEVEL.DEBUG : Purchases.LOG_LEVEL.ERROR);
      if (Platform.OS === "android") {
        Purchases.configure({ apiKey: "goog_gmflPWydPVQwZrhGVnfyaaIHoon" });
        console.log("RevenueCat aguardando chave de produção (goog_...)");
      }
    } catch (e) {
      console.warn("RevenueCat não inicializado (chave de teste em build de produção):", e);
    }
  }, []);

  if (error) {
    return (
      <View className="flex-1 items-center justify-center bg-bg-base px-8">
        <Text className="text-danger text-center">
          Erro ao preparar o banco de dados: {error.message}
        </Text>
      </View>
    );
  }

  if (!success) {
    return (
      <View className="flex-1 items-center justify-center bg-bg-base">
        <ActivityIndicator color="#C97C6D" />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false }} />
    </GestureHandlerRootView>
  );
}
