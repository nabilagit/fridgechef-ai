
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { AnalysisResult, DietaryRestriction } from "../types";
import { decodeBase64, decodeAudioData } from "../utils/audio";

const MODEL_ANALYSIS = 'gemini-3-pro-image-preview';
const MODEL_TTS = 'gemini-2.5-flash-preview-tts';

export async function analyzeFridgeImage(
  base64Image: string,
  dietaryRestriction: DietaryRestriction
): Promise<AnalysisResult> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `
    Analyze this photo of a fridge. 
    1. Identify all visible ingredients.
    2. Suggest 5 recipes that can be made primarily with these ingredients, keeping in mind the dietary restriction: ${dietaryRestriction}.
    3. For recipes, include some essential ingredients even if they are missing from the fridge, so the user can add them to a shopping list.
    Ensure the response is a JSON object.
  `;

  const response = await ai.models.generateContent({
    model: MODEL_ANALYSIS,
    contents: {
      parts: [
        { inlineData: { data: base64Image, mimeType: 'image/jpeg' } },
        { text: prompt }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          detectedIngredients: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          recipes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                name: { type: Type.STRING },
                description: { type: Type.STRING },
                difficulty: { type: Type.STRING, description: "Easy, Medium, or Hard" },
                prepTime: { type: Type.STRING },
                calories: { type: Type.NUMBER },
                ingredients: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING },
                      isMissing: { type: Type.BOOLEAN, description: "True if the ingredient is likely NOT in the fridge based on the image" }
                    },
                    required: ["name", "isMissing"]
                  }
                },
                steps: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                }
              },
              required: ["id", "name", "difficulty", "prepTime", "calories", "ingredients", "steps", "description"]
            }
          }
        },
        required: ["detectedIngredients", "recipes"]
      }
    }
  });

  return JSON.parse(response.text || "{}") as AnalysisResult;
}

export async function speakText(text: string): Promise<void> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  try {
    const response = await ai.models.generateContent({
      model: MODEL_TTS,
      contents: [{ parts: [{ text: `Read this cooking instruction clearly: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      const audioBuffer = await decodeAudioData(decodeBase64(base64Audio), audioCtx, 24000, 1);
      const source = audioCtx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioCtx.destination);
      source.start();
    }
  } catch (error) {
    console.error("Speech generation failed", error);
    // Fallback to native window speech if Gemini TTS fails (e.g. quota)
    const utterance = new SpeechSynthesisUtterance(text);
    window.speechSynthesis.speak(utterance);
  }
}
