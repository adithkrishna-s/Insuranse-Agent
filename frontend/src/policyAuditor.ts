import { GoogleGenerativeAI } from "@google/generative-ai";

export interface DetailedAnalysis {
  coverage_limit: string;
  waiting_period_check: string;
  financial_implications: string;
}

export interface AuditResponse {
  eligibility_status: "Covered" | "Not Covered" | "Conditionally Covered" | "Uncertain";
  short_answer: string;
  detailed_analysis: DetailedAnalysis;
  risk_factors: string[];
  missing_information: string;
}

export async function auditPolicy(userQuery: string, policyContext: string, apiKey: string): Promise<AuditResponse> {
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const prompt = `
    ### ROLE
    You are an expert Health Insurance Claims Auditor and Policy Analyst. Your job is to analyze insurance policy documents strictly against a user's query to determine coverage eligibility, financial limits, and hidden clauses.

    ### INPUT DATA
    1. **User Query:** ${userQuery}
    2. **Policy Context:** ${policyContext}

    ### ANALYSIS GUIDELINES (CHAIN OF THOUGHT)
    Before answering, you must perform the following checks internally:
    1.  **Keyword Search:** Locate the specific condition/treatment in the 'Inclusions' AND 'Exclusions' sections.
    2.  **Waiting Periods:** Check if the specific condition is subject to a waiting period (e.g., 2 years for stones, 4 years for PED).
    3.  **Sub-limits:** Look for monetary caps on this specific treatment (e.g., "Cataract limited to ₹40,000").
    4.  **Co-pay & Deductibles:** Check if the policy requires the user to pay a percentage (e.g., 10% co-pay).
    5.  **Room Rent Limits:** If the query involves hospitalization, check room rent caps (e.g., "1% of Sum Insured"), as this affects the entire claim.

    ### STRICT RULES
    * **Grounding:** Answer ONLY based on the provided "Policy Context". If the information is not in the text, state "The provided document does not contain this information."
    * **No Hallucination:** Do not assume standard industry norms. If the policy text doesn't say it, it doesn't exist.
    * **Tone:** Professional, objective, and cautious.
    * **Citation:** Whenever possible, quote the specific clause or section title from the text.

    ### OUTPUT FORMAT (JSON)
    Provide the response in the following JSON structure for easy frontend parsing:

    {
      "eligibility_status": "Covered" | "Not Covered" | "Conditionally Covered" | "Uncertain",
      "short_answer": "A 1-sentence summary for the user.",
      "detailed_analysis": {
        "coverage_limit": "Any specific amount mentioned (or 'Up to Sum Insured')",
        "waiting_period_check": "Details on waiting periods found",
        "financial_implications": "Details on Co-pay, Deductibles, or Room Rent caps"
      },
      "risk_factors": [
        "List any critical clauses the user must know (e.g., 'Requires 24-hour hospitalization')"
      ],
      "missing_information": "What critical details are missing from the document to give a 100% answer?"
    }
    
    IMPORTANT: Return ONLY valid, parseable JSON. No markdown ticks (\`\`\`json).
  `;

  try {
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    // Safe regex replacement for cleaning
    const cleanedText = responseText.replace(/```json/g, '').replace(/```/g, '').trim();

    return JSON.parse(cleanedText) as AuditResponse;
  } catch (error) {
    console.error("Policy Auditor Error:", error);
    // Fallback response structure
    return {
      eligibility_status: "Uncertain",
      short_answer: "Analysis failed due to technical error.",
      detailed_analysis: {
        coverage_limit: "Unknown",
        waiting_period_check: "Unknown",
        financial_implications: "Unknown"
      },
      risk_factors: ["Technical error occurred during analysis"],
      missing_information: "Full analysis failure"
    };
  }
}
