import { GoogleGenerativeAI } from "@google/generative-ai";

const API_KEY = import.meta.env.VITE_GOOGLE_API_KEY;
const genAI = new GoogleGenerativeAI(API_KEY);

export async function analyzePolicy(provider: string, policyNo: string, dob: string, userQuery: string) {
    // Only Gemini 2.0 Flash was recognized by the API (others returned 404)
    // It may hit rate limits (429), so we handle that specifically.
    const modelName = "gemini-2.0-flash";
    const model = genAI.getGenerativeModel({ model: modelName });

    const prompt = `
    You are an expert Health Insurance Auditor.
    Analyze the following policy context and user query.
    
    Context:
    - User Provider: ${provider}
    - Policy Number: ${policyNo}
    - Date of Birth: ${dob}
    - User Query: ${userQuery}
    
    Policy Knowledge Base (Mocked):
    - ${provider} typically covers 80% of in-network hospital costs.
    - Deductible: ₹5,000.
    - Copay: 10% for seniors (60+), 0% otherwise.
    - Waiting Periods: 2 years for internal congenital, cataract, hernia.
    - Exclusions: Cosmetic, self-inflicted injuries.
    
    Task:
    Provide a concise, direct answer. 
    1. Start with "Covered", "Not Covered", or "Partially Covered".
    2. Explain the reason (e.g., waiting period, limit).
    3. Mention any relevant limits.
    
    Disclaimer: This is an AI estimate. Verify with ${provider}.
  `;

    try {
        const result = await model.generateContent(prompt);
        const response = await result.response;
        return response.text();
    } catch (error: any) {
        console.error("Gemini AI Error:", error);

        if (error.message && error.message.includes("429")) {
            return "**Server Busy**: High traffic on the AI network (Rate Limit). Please wait 30 seconds and try again.";
        }

        return "**Error Analyzing Policy**: I am currently offline or experiecing issues. Please check the console for details.";
    }
}
