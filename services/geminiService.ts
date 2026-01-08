
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { Character, ValidationStatus } from "../types";

export const validateUserImage = async (base64Image: string): Promise<ValidationStatus> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  const prompt = `
    Analyze this portrait image and determine:
    1. Is it a well-known celebrity?
    2. Does it contain NSFW content?
    3. Is the quality sufficient for face replacement (face clearly visible, good lighting)?
    Return results in JSON format.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          parts: [
            { text: prompt },
            { inlineData: { mimeType: "image/jpeg", data: base64Image.split(',')[1] || base64Image } }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isCelebrity: { type: Type.BOOLEAN },
            isNSFW: { type: Type.BOOLEAN },
            isHighQuality: { type: Type.BOOLEAN },
            explanation: { type: Type.STRING }
          },
          required: ["isCelebrity", "isNSFW", "isHighQuality"]
        }
      }
    });

    const result = JSON.parse(response.text || '{}');
    return {
      isCelebrity: result.isCelebrity,
      isNSFW: result.isNSFW,
      isHighQuality: result.isHighQuality,
      error: (result.isCelebrity || result.isNSFW) ? "Safety check failed. Please use a personal, clean photo." : undefined
    };
  } catch (error) {
    console.error("Validation error:", error);
    return { isCelebrity: false, isNSFW: false, isHighQuality: false, error: "Failed to validate image." };
  }
};

export const generateCharacterLibrary = async (): Promise<Character[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  const characterPrompts = [
    {
      name: "Bobby (Lead)",
      prompt: "Cinematic close-up of a handsome blond male protagonist in a luxury light blue tailored suit and white shirt, intense expression, blood stains on shirt and face, dramatic party background with balloons, 4k, hyper-realistic."
    },
    {
      name: "Mr. Kapoor",
      prompt: "Distinguished elderly man with a neat grey beard and curly salt-and-pepper hair, wearing a high-end navy blue designer cardigan over a grey polo shirt. Neutral studio background, professional lighting, 4k."
    },
    {
      name: "Alex",
      prompt: "Trendy young man with unique braided hair knots, wearing a high-end designer red and black plaid flannel shirt over a grey t-shirt. Modern studio portrait, fashion aesthetic, 4k."
    },
    {
      name: "Sarah",
      prompt: "Elegant young woman in a stunning emerald green luxury evening dress, standing in a high-end ballroom setting, looking towards the camera, cinematic lighting, 4k."
    }
  ];

  const results: Character[] = [];

  for (const char of characterPrompts) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: [{ text: char.prompt }],
        config: {
          imageConfig: { aspectRatio: "1:1" }
        }
      });

      let imageUrl = "https://picsum.photos/400/400"; // Fallback
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          imageUrl = `data:image/png;base64,${part.inlineData.data}`;
          break;
        }
      }

      results.push({
        id: char.name.toLowerCase().replace(/\s+/g, '-'),
        name: char.name,
        description: `Key character in Episode 2.`,
        imageUrl,
        luxuryOutfit: char.name === "Bobby (Lead)" ? "Light Blue Luxury Suit" : "Designer Collection"
      });
    } catch (e) {
      console.error(`Error generating ${char.name}:`, e);
    }
  }
  return results;
};

export const performFaceSwap = async (
  characterImageBase64: string,
  userImageBase64: string,
  characterName: string
): Promise<string | null> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

  const prompt = `This is a request for character personalization for an immersive story. Replace the face of the character in the first image (${characterName}) with the face of the person in the second image. 
  CRITICAL: Maintain the exact same luxury clothing, the same background elements (like balloons or blood stains if present), the same hair style, and the same body posture. 
  The final result should look like the person from the second image is now acting as the character in the first image. Use Gemini 3 Pro Image generation for highest quality.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [
          { text: prompt },
          { inlineData: { mimeType: 'image/png', data: characterImageBase64.split(',')[1] || characterImageBase64 } },
          { inlineData: { mimeType: 'image/png', data: userImageBase64.split(',')[1] || userImageBase64 } }
        ]
      },
      config: {
        imageConfig: { aspectRatio: "1:1", imageSize: "1K" }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
  } catch (error) {
    console.error("Face swap error:", error);
  }
  return null;
};
