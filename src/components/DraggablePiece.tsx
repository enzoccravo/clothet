import { Image, StyleSheet } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, runOnJS } from "react-native-reanimated";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { colors } from "@/theme/tokens";

export type PieceTransform = {
  x: number;
  y: number;
  scale: number;
  rotation: number;
};

type Props = {
  imageUri: string;
  initial: PieceTransform;
  zIndex: number;
  selected: boolean;
  onSelect: () => void;
  onTransformEnd: (t: PieceTransform) => void;
};

const SIZE = 120;

export function DraggablePiece({ imageUri, initial, zIndex, selected, onSelect, onTransformEnd }: Props) {
  const x = useSharedValue(initial.x);
  const y = useSharedValue(initial.y);
  const scale = useSharedValue(initial.scale);
  const rotation = useSharedValue(initial.rotation);

  const startX = useSharedValue(initial.x);
  const startY = useSharedValue(initial.y);
  const startScale = useSharedValue(initial.scale);
  const startRotation = useSharedValue(initial.rotation);

  function commit() {
    onTransformEnd({ x: x.value, y: y.value, scale: scale.value, rotation: rotation.value });
  }

  const pan = Gesture.Pan()
    .onBegin(() => {
      startX.value = x.value;
      startY.value = y.value;
      runOnJS(onSelect)();
    })
    .onUpdate((e) => {
      x.value = startX.value + e.translationX;
      y.value = startY.value + e.translationY;
    })
    .onEnd(() => runOnJS(commit)());

  const pinch = Gesture.Pinch()
    .onBegin(() => {
      startScale.value = scale.value;
    })
    .onUpdate((e) => {
      scale.value = Math.max(0.4, Math.min(startScale.value * e.scale, 3));
    })
    .onEnd(() => runOnJS(commit)());

  const rotate = Gesture.Rotation()
    .onBegin(() => {
      startRotation.value = rotation.value;
    })
    .onUpdate((e) => {
      rotation.value = startRotation.value + e.rotation;
    })
    .onEnd(() => runOnJS(commit)());

  // Um toque parado (sem arrastar) não ativa o Pan — precisa de um gesto
  // de Tap dedicado pra selecionar a peça de forma confiável.
  const tap = Gesture.Tap().onEnd(() => runOnJS(onSelect)());

  // Race: o primeiro gesto que "ativa" ganha a prioridade. Um toque rápido
  // sem movimento ativa o Tap; um toque com arrasto ativa o Pan (o Tap
  // falha automaticamente ao ultrapassar a distância máxima dele).
  const composed = Gesture.Race(tap, Gesture.Simultaneous(pan, pinch, rotate));

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      { scale: scale.value },
      { rotateZ: `${rotation.value}rad` },
    ],
  }));

  return (
    <GestureDetector gesture={composed}>
      <Animated.View
        style={[
          styles.piece,
          animatedStyle,
          { zIndex, borderColor: selected ? colors.terracotta : "transparent" },
        ]}
      >
        <Image source={{ uri: imageUri }} style={styles.image} resizeMode="contain" />
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  piece: {
    position: "absolute",
    width: SIZE,
    height: SIZE,
    borderWidth: 2,
    borderRadius: 8,
  },
  image: { width: "100%", height: "100%" },
});
