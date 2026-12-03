import AsyncStorage from "@react-native-async-storage/async-storage";
import { countAllPieces } from "@/db/queries";
import { getPremiumMock } from "./monetization";

const LIMITS_KEY = "@clothet_limits";

// Limites Oficiais
export const PIECES_LIMIT = 100; 
export const BG_REMOVAL_DAILY_LIMIT = 20;

type LimitsState = {
  bgRemovals: {
    date: string; // YYYY-MM-DD
    count: number;
  };
  bonusPiecesAllowed: number; // Quantas peças a mais ganhou vendo Ads
  bonusRemovalsAllowed: number; // Quantas remoções a mais ganhou hoje vendo Ads
};

async function getLimitsState(): Promise<LimitsState> {
  const data = await AsyncStorage.getItem(LIMITS_KEY);
  if (data) {
    return JSON.parse(data);
  }
  return {
    bgRemovals: { date: new Date().toISOString().split("T")[0], count: 0 },
    bonusPiecesAllowed: 0,
    bonusRemovalsAllowed: 0,
  };
}

async function saveLimitsState(state: LimitsState) {
  await AsyncStorage.setItem(LIMITS_KEY, JSON.stringify(state));
}

function getTodayString() {
  return new Date().toISOString().split("T")[0];
}

// ------------------------------------
// VERIFICAÇÕES (USADAS NA UI PARA BLOQUEAR AÇÕES)
// ------------------------------------

export async function canAddPiece(): Promise<boolean> {
  if (await getPremiumMock()) return true;
  
  const currentCount = await countAllPieces();
  const state = await getLimitsState();
  
  return currentCount < (PIECES_LIMIT + state.bonusPiecesAllowed);
}

export async function canRemoveBackground(): Promise<boolean> {
  if (await getPremiumMock()) return true;
  
  const state = await getLimitsState();
  const today = getTodayString();
  
  // Reseta se virou o dia
  if (state.bgRemovals.date !== today) {
    state.bgRemovals = { date: today, count: 0 };
    state.bonusRemovalsAllowed = 0; // Bônus de remoção também expira diariamente
    await saveLimitsState(state);
    return true; // Acabou de resetar, então pode
  }
  
  return state.bgRemovals.count < (BG_REMOVAL_DAILY_LIMIT + state.bonusRemovalsAllowed);
}

// ------------------------------------
// AÇÕES (EXECUTADAS APÓS SUCESSO/USO)
// ------------------------------------

export async function grantBonusPiece(amount: number = 1) {
  const state = await getLimitsState();
  state.bonusPiecesAllowed += amount;
  await saveLimitsState(state);
}

export async function grantBonusRemoval(amount: number = 1) {
  const state = await getLimitsState();
  // Se ele ganhou bônus, mas o dia tinha virado, reseta primeiro
  const today = getTodayString();
  if (state.bgRemovals.date !== today) {
    state.bgRemovals = { date: today, count: 0 };
    state.bonusRemovalsAllowed = 0;
  }
  
  state.bonusRemovalsAllowed += amount;
  await saveLimitsState(state);
}

export async function incrementBackgroundRemoval() {
  if (await getPremiumMock()) return; // Não conta para premium
  
  const state = await getLimitsState();
  const today = getTodayString();
  
  if (state.bgRemovals.date !== today) {
    state.bgRemovals = { date: today, count: 1 };
    state.bonusRemovalsAllowed = 0;
  } else {
    state.bgRemovals.count += 1;
  }
  
  await saveLimitsState(state);
}

// Para testes manuais
export async function resetLimits() {
  await AsyncStorage.removeItem(LIMITS_KEY);
}
