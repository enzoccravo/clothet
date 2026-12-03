import {
  removeBackground,
  isBackgroundRemovalSupported,
} from "@six33/react-native-bg-removal";

export type BackgroundRemovalResult =
  | { supported: true; uri: string }
  | { supported: false };

/**
 * Verifica se o motor on-device (iOS 17+ Vision / Android MLKit Subject
 * Segmentation) está disponível neste aparelho específico.
 *
 * Importante: essa checagem nunca deve lançar erro pro resto do app —
 * se a própria checagem falhar, tratamos como "não suportado" e seguimos
 * pro fluxo manual, que é sempre válido em qualquer dispositivo.
 */
export async function isOnDeviceRemovalSupported(): Promise<boolean> {
  try {
    return await isBackgroundRemovalSupported();
  } catch {
    return false;
  }
}

/**
 * Tenta remover o fundo no próprio dispositivo. Retorna supported: false
 * tanto quando o aparelho não tem o motor disponível quanto quando a
 * remoção falha por qualquer outro motivo — a tela chamadora trata os
 * dois casos da mesma forma: pede a imagem já processada manualmente.
 */
export async function removeBackgroundOnDevice(
  imageUri: string
): Promise<BackgroundRemovalResult> {
  const supported = await isOnDeviceRemovalSupported();
  if (!supported) return { supported: false };

  try {
    const resultUri = await removeBackground(imageUri);
    return { supported: true, uri: resultUri };
  } catch {
    return { supported: false };
  }
}

/**
 * Remove o fundo na nuvem (Hugging Face API) como fallback para
 * dispositivos não suportados.
 */
export async function removeBackgroundCloud(
  imageUri: string,
  token: string
): Promise<string | null> {
  try {
    const formData = new FormData();
    formData.append("image_file", {
      uri: imageUri,
      name: "image.jpg",
      type: "image/jpeg",
    } as any);
    
    // Usando remove.bg provisoriamente (como fallback)
    const response = await fetch("https://api.remove.bg/v1.0/removebg", {
      method: "POST",
      headers: {
        "X-Api-Key": token,
      },
      body: formData,
    });

    if (!response.ok) {
      throw new Error("Falha na API da Nuvem");
    }

    const blob = await response.blob();
    
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve(reader.result as string);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.error("Cloud removal error:", error);
    return null;
  }
}
