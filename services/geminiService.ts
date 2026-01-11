
import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisPayload, ScanResult, ThreatLevel } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "" });

export const performDeepAnalysis = async (payload: AnalysisPayload): Promise<ScanResult> => {
  const isUnsecureProtocol = payload.url.toLowerCase().startsWith('http://');

  const parts: any[] = [
    { text: `
      Act as PROJECT VOID Sentinel Core, a high-level digital security analyzer using the "Six Eyes" level of precision.
      
      CRITICAL MISSION:
      Analyze the provided digital artifact for scams, phishing, fee-traps, and specifically TYPOSQUATTING or BRAND IMPERSONATION.
      
      DOMAIN AUTHENTICITY RULES:
      - Be extremely critical of domains that mimic famous brands but use non-standard TLDs or slight spelling variations.
      - EXAMPLE: flipkart.com is the ONLY official global domain. flipkart.in, flip-kart.com, or flipkart-deals.site are HIGHLY SUSPICIOUS.
      - EXAMPLE: amazon.com vs amozon.com or amazon-support.net.
      - If a domain looks like a major brand but the extension doesn't match the known official one, give it a low score (<30).

      THREAT LEVEL SCALE (0-100 Score):
      - 0-25: CRITICAL THREAT (Highest risk, likely active scam)
      - 26-50: HIGH THREAT (Suspicious behavior detected)
      - 51-75: MEDIUM THREAT (Warning signs present)
      - 76-100: LOW THREAT / SAFE (Verified domain)

      OUTPUT REQUIREMENTS:
      1. overallScore: Int 0-100.
      2. confidenceScore: Int 0-100.
      3. threatLevel: String ("CRITICAL", "HIGH", "MEDIUM", or "LOW").
      4. summary: Concise explanation in English.
      5. summaryHindi: A full, natural Hindi translation. Use clear Hindi words.
      6. recommendation: Final verdict in English.
      7. recommendationHindi: A full, natural Hindi translation of the verdict. Avoid mixing too many English words; make it sound like a native security warning.
      8. nextActions: Mandatory list of 2-4 safety steps for the user.

      Return JSON only.
    ` }
  ];

  if (payload.base64Image) {
    parts.push({ inlineData: { mimeType: 'image/jpeg', data: payload.base64Image } });
  }

  parts.push({ text: `INPUT VECTOR: URL: ${payload.url}, CONTENT: ${payload.textContent}, UNSECURED_PROTOCOL: ${isUnsecureProtocol}` });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: { parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallScore: { type: Type.NUMBER },
            confidenceScore: { type: Type.NUMBER },
            threatLevel: { type: Type.STRING },
            summary: { type: Type.STRING },
            summaryHindi: { type: Type.STRING },
            recommendation: { type: Type.STRING },
            recommendationHindi: { type: Type.STRING },
            detectedThreats: { type: Type.ARRAY, items: { type: Type.STRING } },
            nextActions: { type: Type.ARRAY, items: { type: Type.STRING } },
            impactSimulator: { type: Type.ARRAY, items: { type: Type.STRING } },
            layerResults: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  layerId: { type: Type.NUMBER },
                  threatDetected: { type: Type.BOOLEAN },
                  details: { type: Type.STRING }
                },
                required: ["layerId", "threatDetected", "details"]
              }
            }
          },
          required: ["overallScore", "confidenceScore", "threatLevel", "summary", "summaryHindi", "recommendation", "recommendationHindi", "detectedThreats", "nextActions", "impactSimulator", "layerResults"]
        }
      }
    });

    return JSON.parse(response.text) as ScanResult;
  } catch (e) {
    console.error("Sentinel Engine Failure", e);
    throw e;
  }
};
