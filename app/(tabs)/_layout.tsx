import { Tabs, useRouter } from "expo-router";
import { View, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/tokens";
import { usePremiumStatus } from "@/services/monetization";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function TabsLayout() {
  const isPremium = usePremiumStatus();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 relative">
      <Tabs
        initialRouteName="guarda-roupa/index"
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.terracotta,
          tabBarInactiveTintColor: colors.inkSoft,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.hairline,
            // Adicionamos um pouco de margem horizontal para abrir espaço pro botão central
            paddingHorizontal: 20
          },
        }}
      >
        <Tabs.Screen
          name="guarda-roupa/index"
          options={{
            title: "Guarda-roupa",
            tabBarIcon: ({ color, size }) => <Feather name="grid" size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="looks/index"
          options={{
            title: "Looks",
            tabBarIcon: ({ color, size }) => <Feather name="image" size={size} color={color} />,
          }}
        />
      </Tabs>

      {/* Botão Flutuante do Premium */}
      {/*<View
        style={{
          position: 'absolute',
          bottom: insets.bottom + 6,
          left: 0,
          right: 0,
          alignItems: 'center',
          pointerEvents: 'box-none'
        }}
      >
        <Pressable
          onPress={() => router.push('/paywall')}
          className={`items-center justify-center rounded-full ${isPremium
            ? 'w-10 h-10 bg-surface border border-hairline opacity-70'
            : 'w-12 h-12 bg-blush shadow-md opacity-85 mb-1'
            }`}
        >
          <Feather
            name="star"
            size={isPremium ? 20 : 28}
            color={isPremium ? colors.inkSoft : colors.terracotta}
          />
        </Pressable>
      </View>*/}
    </View>
  );
}
