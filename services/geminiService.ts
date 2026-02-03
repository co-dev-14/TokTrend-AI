
import { GoogleGenAI, Type } from "@google/genai";
import { ContentIdea, TrendAnalysis } from "../types";

const getClient = () => {
  return new GoogleGenAI({
    apiKey: "AIzaSyDiT2HziFdkdFq55YhfbxPrLWnbnb38xSc"
  });
};


export const researchTikTokTrends = async (profileName: string): Promise<TrendAnalysis> => {
  const ai = getClient();
  const prompt = `Lakukan riset mendalam tentang profil bisnis: "${profileName}".
  Sangat penting: PT CRYSTAL BIRU MEULIGO adalah perusahaan Penempatan Pekerja Migran Indonesia (P3MI) resmi.
  Gunakan Google Search untuk mendapatkan data terbaru 2024/2025:
  1. Business Core: Penempatan PMI ke negara tujuan (Taiwan, Hongkong, Malaysia, Jepang, dll).
  2. Competitive Edge: Bagaimana agensi PMI lain menggunakan TikTok?
  3. Market Trends: Cari tren "Pekerja Migran" atau "TKW/TKI" yang sedang viral.
  Berikan laporan analisis dalam bahasa Indonesia yang sangat strategis.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: { tools: [{ googleSearch: {} }] },
  });

  const text = response.text || "Gagal melakukan riset sistem.";
  const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((chunk: any) => ({
    title: chunk.web?.title || 'Data Intelijen PMI',
    uri: chunk.web?.uri || '#'
  })) || [];

  return {
    summary: text,
    hotTopics: ["Tren Keberangkatan PMI", "Info Gaji Luar Negeri 2025", "Konten Edukasi BP2MI"],
    sources: sources,
  };
};

export const generateCaptionFromImage = async (base64Image: string, mimeType: string): Promise<string> => {
  const ai = getClient();
  const prompt = `Analisis foto ini untuk PT CRYSTAL BIRU MEULIGO (P3MI Resmi). 
  Buatlah 3 variasi caption TikTok yang sangat menarik (High-Engagement):
  1. Variasi EDUKASI: Menjelaskan proses legal atau info kerja berdasarkan apa yang terlihat di foto.
  2. Variasi EMOSIONAL: Fokus pada perjuangan, kesuksesan, atau keluarga di rumah.
  3. Variasi VIRAL: Singkat, padat, menggunakan hook yang sedang tren di TikTok Indonesia.
  
  Tambahkan hashtag relevan seperti #PTCrystalBiruMeuligo #PMI #KerjaLuarNegeri #PahlawanDevisa.
  Pastikan tone bahasa santai namun tetap menunjukkan kredibilitas perusahaan resmi.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [
      {
        inlineData: {
          data: base64Image,
          mimeType: mimeType,
        },
      },
      { text: prompt },
    ],
  });

  return response.text || "Gagal menghasilkan caption.";
};

export const generateIdeas = async (profileName: string, analysisData: string): Promise<ContentIdea[]> => {
  const ai = getClient();
  const prompt = `Buat 10 ide konten TikTok untuk PT CRYSTAL BIRU MEULIGO berdasarkan data: ${analysisData.substring(0, 500)}. 
  Gunakan prinsip ATM (Amati, Tiru, Modifikasi). Berikan dalam format JSON.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            hook: { type: Type.STRING },
            concept: { type: Type.STRING },
            visualStyle: { type: Type.STRING },
            audioSuggestion: { type: Type.STRING },
            estimatedDuration: { type: Type.STRING }
          },
          required: ["title", "hook", "concept", "visualStyle", "audioSuggestion", "estimatedDuration"]
        }
      }
    }
  });

  try {
    return JSON.parse(response.text || "[]").map((item: any, idx: number) => ({ ...item, id: `idea-${Date.now()}-${idx}` }));
  } catch (e) { return []; }
};

export const generateScript = async (idea: ContentIdea): Promise<string> => {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Buat skrip TikTok detail: ${JSON.stringify(idea)}`,
  });
  return response.text || "Gagal membuat skrip.";
};
