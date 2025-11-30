import { GoogleGenAI, Type, SchemaType } from "@google/genai";
import { Character, Episode, Scene } from "../types";

// Helper to get the AI client. 
// Critical: For Veo (Video) and high-quality Image, we need to ensure the key is selected via the specialized UI if required.
const getAiClient = async () => {
  // If we need to check for a specific key selection for paid features (Veo), we do it here.
  // However, standard initialization uses process.env.API_KEY. 
  // The UI will handle the explicit key selection flow for Veo before calling this if needed.
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

// --- Script Generation ---

export const generateEpisodeScript = async (theme: string): Promise<Episode> => {
  const ai = await getAiClient();
  
  const systemInstruction = `
    You are a professional children's TV show writer for a 3D animated series (ages 8-12).
    Your goal is to create a complete episode script based on the provided theme.
    
    Adhere to these rules:
    1. Create 4 unique classmates (Age 8-12).
    2. Define a funny, lighthearted story with 6-8 scenes.
    3. Total runtime approx 5 minutes (approx 45-60s per scene).
    4. 3D animation style descriptions.
    5. Clean humor, Kushi TV-style energy.
    6. End with a moral.
  `;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      theme: { type: Type.STRING },
      moral: { type: Type.STRING },
      characters: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            age: { type: Type.INTEGER },
            personality: { type: Type.STRING },
            role: { type: Type.STRING },
            funnyTrait: { type: Type.STRING },
            appearance: { type: Type.STRING, description: "Detailed 3D visual description (clothing, hair, colors)" },
          }
        }
      },
      scenes: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.INTEGER },
            title: { type: Type.STRING },
            duration: { type: Type.STRING },
            visualDescription: { type: Type.STRING, description: "Camera angles, actions, lighting, 3D style notes" },
            soundNotes: { type: Type.STRING },
            animationNotes: { type: Type.STRING },
            dialogueScript: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  characterName: { type: Type.STRING },
                  text: { type: Type.STRING },
                  action: { type: Type.STRING, description: "Accompanying action or expression" }
                }
              }
            }
          }
        }
      }
    },
    required: ["title", "characters", "scenes", "moral"]
  };

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: `Generate a comic episode script with the theme: "${theme}"`,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: responseSchema,
      temperature: 0.8, // Slightly creative
    }
  });

  if (!response.text) throw new Error("No text returned from API");
  return JSON.parse(response.text) as Episode;
};

// --- Image Generation (Characters) ---

export const generateCharacterImage = async (character: Character): Promise<string> => {
  const ai = await getAiClient();
  // Using the high quality image model for better 3D character visualization
  const model = "gemini-3-pro-image-preview";
  
  const prompt = `
    Full body 3D character design of a kid named ${character.name}, age ${character.age}.
    Style: Pixar/Disney animation style, vibrant colors, 4k render.
    Appearance: ${character.appearance}.
    Personality: ${character.personality}.
    White background.
  `;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      imageConfig: {
        aspectRatio: "1:1",
        imageSize: "1K"
      }
    }
  });

  // Extract image
  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData && part.inlineData.data) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("Failed to generate image");
};

// --- Video Generation (Veo) ---

export const generateSceneVideo = async (sceneDescription: string): Promise<string> => {
  // Ensure we have a fresh client, potentially with an updated key if the flow requires it
  const ai = await getAiClient();
  const model = "veo-3.1-fast-generate-preview";

  const prompt = `
    Cinematic 3D animated scene.
    ${sceneDescription}
    Style: High quality 3D cartoon, vibrant lighting, expressive characters.
  `;

  let operation = await ai.models.generateVideos({
    model,
    prompt,
    config: {
      numberOfVideos: 1,
      resolution: '720p',
      aspectRatio: '16:9'
    }
  });

  // Poll for completion
  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5s
    operation = await ai.operations.getVideosOperation({ operation });
  }

  const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!videoUri) throw new Error("Video generation failed");

  // Append Key for fetching
  return `${videoUri}&key=${process.env.API_KEY}`;
};

// --- TTS Generation ---

export const generateSpeech = async (text: string, voiceName: string = 'Puck'): Promise<ArrayBuffer> => {
  const ai = await getAiClient();
  const model = "gemini-2.5-flash-preview-tts";

  const response = await ai.models.generateContent({
    model,
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName }
        }
      }
    }
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) throw new Error("No audio generated");

  // Decode base64 to ArrayBuffer
  const binaryString = atob(base64Audio);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
};

// Helper for voice assignment
export const VOICE_OPTIONS = ['Kore', 'Puck', 'Fenrir', 'Zephyr'];
export const getRandomVoice = () => VOICE_OPTIONS[Math.floor(Math.random() * VOICE_OPTIONS.length)];
