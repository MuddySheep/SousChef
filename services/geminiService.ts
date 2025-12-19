
import { GoogleGenAI, GenerateContentResponse, Type } from "@google/genai";
import { SYSTEM_PROMPT } from "../constants";

export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    // Fix: Initialize GoogleGenAI strictly using process.env.API_KEY without fallback as per guidelines
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  async getChatResponse(message: string, context: string, history: any[] = []) {
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          ...history,
          { role: 'user', parts: [{ text: `[Context: ${context}] ${message}` }] }
        ],
        config: {
          systemInstruction: SYSTEM_PROMPT,
          temperature: 0.7,
        }
      });

      // Fix: Access response.text property directly as per guidelines
      return response.text || "I'm sorry, I couldn't process that culinary inquiry.";
    } catch (error) {
      console.error("Gemini API Error:", error);
      return "The kitchen is currently busy. Please try asking Sous again in a moment.";
    }
  }

  async generateQuizQuestions(lessonContent: string) {
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Generate 3 multiple-choice quiz questions based on this culinary lesson content: ${lessonContent}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctAnswer: { type: Type.STRING }
              },
              // Fix: Added propertyOrdering as recommended in JSON Response guidelines
              propertyOrdering: ["question", "options", "correctAnswer"],
            }
          }
        }
      });
      // Fix: Use response.text directly (getter property, not a method)
      return JSON.parse(response.text || "[]");
    } catch (error) {
      console.error("Gemini Quiz Error:", error);
      return [];
    }
  }

  async getCurriculumInsights(data: any) {
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: `Analyze this student data and provide curriculum gap analysis and improvement suggestions: ${JSON.stringify(data)}`,
        config: {
          responseMimeType: "application/json",
          // Fix: Added basic responseSchema for better structure and reliability
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              suggestions: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              }
            },
            required: ["suggestions"]
          }
        }
      });
      // Fix: Access response.text property directly as per guidelines
      return JSON.parse(response.text || "{}");
    } catch (error) {
      console.error("Gemini Insight Error:", error);
      return { suggestions: ["Add more practical demos for mother sauces."] };
    }
  }
}

export const geminiService = new GeminiService();
