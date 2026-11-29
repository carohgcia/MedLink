// src/services/aiClient.js
// Único archivo que conoce al proveedor de IA (versión Gemini).

require('dotenv').config();
const { GoogleGenAI } = require('@google/genai');

const ai = new GoogleGenAI({ apiKey: process.env.AI_API_KEY });
const MODEL = process.env.AI_MODEL || 'gemini-2.5-flash';

async function askAI(systemPrompt, userMessage) {
  const call = ai.models.generateContent({
    model: MODEL,
    contents: userMessage,
    config: {
      systemInstruction: systemPrompt,
      temperature: 0,
    },
  });

  // Límite de 25 s: si la IA no responde, se lanza un error
  const timeout = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('La IA tardó demasiado en responder')), 25000)
  );

  const response = await Promise.race([call, timeout]);
  return response.text;
}

module.exports = { askAI };

