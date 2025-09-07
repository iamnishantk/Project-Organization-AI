import { GoogleGenAI, Modality } from "@google/genai";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  // This will be caught by the App component and shown to the user.
  throw new Error("The API_KEY environment variable is not set. Please configure it to use the application.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const BASE_PROMPT = `You are a world-class interior designer and professional organizer.

Your task is to digitally rearrange the objects in this image to create a space that is tidy, well-organized, and aesthetically pleasing according to the specified style.

- Maintain the original objects and the overall structure of the environment.
- Do not add or remove objects unless it is essential for the chosen style (e.g., decluttering for minimalism).
- Specifically, look for any scattered papers, documents, or mail. Group them together and stack them into a single, neat pile unless the style dictates otherwise.
- Ensure the final image is photorealistic and blends seamlessly with the original's quality.
- Along with the organized image, provide a brief bulleted list of the main changes you made, describing which objects you tidied or organized. For example:
- Straightened the books on the shelf.
- Folded the blanket on the chair.
- Arranged the pillows on the bed.`;

const getStyleInstructions = (style: string): string => {
  switch (style.toLowerCase()) {
    case 'minimalist':
      return `
STYLE: MINIMALIST
- Declutter aggressively. Remove non-essential items from surfaces to create a sense of spaciousness.
- Emphasize clean lines and geometric shapes. Align objects neatly.
- Use a neutral color palette. You may subtly tone down overly bright colors if possible.
- Focus on function and simplicity. Every item should have a purpose.`;
    case 'bohemian':
      return `
STYLE: BOHEMIAN
- Create a relaxed, eclectic, and cozy atmosphere.
- Incorporate natural materials and textures. If there are plants, make them a feature.
- Layer textiles like blankets and rugs in an artful, casual way.
- Group objects in a way that looks curated but not rigid. Think artistic clusters.
- Use a warm, earthy color palette.`;
    case 'modern':
      return `
STYLE: MODERN
- Focus on clean, crisp lines and simple forms. Avoid ornate details.
- Use a simple color palette, often monochromatic with selective accent colors.
- Materials like metal, glass, and plastic can be emphasized.
- Organization should be sleek and unobtrusive. Hide clutter away if possible.`;
    case 'standard':
    default:
      return `
STYLE: STANDARD
- Tidy up the existing items without imposing a strong new aesthetic.
- Straighten objects, stack loose items, and create a general sense of order.
- The goal is a clean and functional version of the original space.`;
  }
};

const getFocusInstructions = (focusArea: string): string => {
    if (!focusArea.trim()) {
        return '';
    }
    return `
USER-SPECIFIED FOCUS:
- The user has added one or more circular markers on the image to highlight specific areas.
- Pay special attention to the object(s) within or right next to ALL of these markers.
- Prioritize tidying and organizing the elements at ALL marked locations above all other changes.`;
};


interface OrganizedResult {
  imageB64?: string;
  text?: string;
}

export const organizeImageWithGemini = async (
  base64ImageData: string,
  mimeType: string,
  style: string,
  focusArea: string,
): Promise<OrganizedResult> => {
  try {
    const styleInstructions = getStyleInstructions(style);
    const focusInstructions = getFocusInstructions(focusArea);
    const finalPrompt = `${BASE_PROMPT}\n\n${styleInstructions}${focusInstructions}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image-preview',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64ImageData,
              mimeType: mimeType,
            },
          },
          {
            text: finalPrompt,
          },
        ],
      },
      config: {
        responseModalities: [Modality.IMAGE, Modality.TEXT],
      },
    });

    const result: OrganizedResult = {};

    if (response.candidates && response.candidates.length > 0) {
      for (const part of response.candidates[0].content.parts) {
        if (part.text) {
          result.text = part.text;
        } else if (part.inlineData) {
          result.imageB64 = part.inlineData.data;
        }
      }
    }
    
    if (!result.imageB64) {
        throw new Error("The AI model did not return an organized image. It may not have been able to process the request. Please try a different image.");
    }

    return result;
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    if (error instanceof Error) {
        throw new Error(`Failed to organize image: ${error.message}`);
    }
    throw new Error("An unknown error occurred while communicating with the AI model.");
  }
};