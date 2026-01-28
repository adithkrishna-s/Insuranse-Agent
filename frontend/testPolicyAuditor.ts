import { auditPolicy } from "./src/policyAuditor";
import dotenv from "dotenv";

dotenv.config();

const mockPolicyContext = `
**Inclusions:**
- In-patient hospitalization expenses are covered up to the Sum Insured.
- Cataract treatment is covered after a waiting period of 2 years, limited to ₹40,000 per eye.
- Renal stones are covered after 2 years.
- Pre-existing diseases (PED) are covered after 4 consecutive policy years.

**Exclusions:**
- Cosmetic surgeries are not covered.
- Dental treatment is excluded unless arising from an accident requiring hospitalization.
- Maternity expenses are not covered in this plan.

**Financial Limits:**
- Room rent limit: 1% of Sum Insured per day.
- ICU rent limit: 2% of Sum Insured per day.
- Co-pay: 20% co-pay applies if the insured is above 60 years of age at entry.
`;

const queries = [
    "Can I claim for cataract surgery? I've had the policy for 1 year.",
    "Is kidney stone removal covered? I've had the policy for 3 years.",
    "I need dental implants after a car accident. Is it covered?",
    "Does this covers maternity?"
];

const API_KEY = process.env.VITE_GOOGLE_API_KEY || "";

async function testAuditor() {
    console.log("Starting Policy Auditor Test...\n");

    if (!API_KEY) {
        console.error("API Key not found in env!");
        return;
    }

    for (const query of queries) {
        console.log(`--- Query: "${query}" ---`);
        try {
            const result = await auditPolicy(query, mockPolicyContext, API_KEY);
            console.log(JSON.stringify(result, null, 2));
        } catch (error: any) {
            console.error("Test Error:", error.message);
        }
        console.log("\n");
    }
}

testAuditor();
