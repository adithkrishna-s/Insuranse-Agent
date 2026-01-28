import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";
import path from "path";

// Load .env from same directory
dotenv.config();

const API_KEY = process.env.VITE_GOOGLE_API_KEY || "";

if (!API_KEY) {
    console.error("VITE_GOOGLE_API_KEY not found in .env file");
    process.exit(1);
}

const genAI = new GoogleGenerativeAI(API_KEY);

async function testGemini() {
    console.log("Testing Gemini API connectivity...");
    // Test multiple model names to find one that works for this API key/Region
    const modelsToTry = [
        "gemini-2.0-flash",         // WORKED (Rate Limited)
        "gemini-1.5-flash",         // Standard Alias
        "gemini-1.5-flash-001",     // Specific Version
        "gemini-1.5-flash-latest",  // Latest Alias
        "gemini-pro",               // 1.0 Pro
        "gemini-1.5-pro"            // 1.5 Pro
    ];

    for (const modelName of modelsToTry) {
        console.log(`Trying model: ${modelName}...`);
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent("Hello! Are you working?");
            const response = await result.response;
            console.log(`Success with ${modelName}:`, response.text());
            console.log("Gemini API is working correctly.");
            return; // Exit on first success
        } catch (error: any) {
            console.error(`Failed with ${modelName}:`, error.message);
        }
    }
    console.error("All models failed.");
}

testGemini();
