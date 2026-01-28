import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';

/**
 * Interface for API Setu Insurance Certificate Parameters
 * These change based on the provider (e.g., Oriental Insurance vs LIC)
 */
export interface CertificateParameters {
  [key: string]: string;
}

/**
 * Example parameters for Oriental Health Insurance:
 * {
 *   "POLNO": "215700/31/2020/211",
 *   "STARTDT": "13-APR-2019",
 *   "INSCODE": "99999999"
 * }
 */

export interface ApiSetuRequest {
  txnId: string;
  format: 'json' | 'pdf';
  certificateParameters: CertificateParameters;
  consentArtifact: {
    consent: {
      consentId: string;
      timestamp: string;
      dataConsumer: { id: string };
      dataProvider: { id: string };
      purpose: { description: string };
      user: { id: string; idType: string; otp: string };
      permission: { access: string; dateRange: { from: string; to: string } };
    };
  };
}

export class ApiSetuInsuranceClient {
  private readonly baseUrl = 'https://apisetu.gov.in/certificate/v3';
  private readonly apiKey: string;
  private readonly clientId: string;

  constructor(apiKey: string, clientId: string) {
    this.apiKey = apiKey;
    this.clientId = clientId;
  }

  /**
   * Fetches policy details from API Setu
   * @param provider One of: 'orientalinsurance', 'licindia', 'acko', etc.
   * @param endpoint One of: 'hlipc' (Health), 'podoc' (Policy Doc), etc.
   * @param params Provider specific parameters
   */
  async fetchInsuranceDetails(provider: string, endpoint: string, params: CertificateParameters) {
    const url = `${this.baseUrl}/${provider}/${endpoint}`;

    const body: ApiSetuRequest = {
      txnId: uuidv4(),
      format: 'json',
      certificateParameters: params,
      consentArtifact: {
        consent: {
          consentId: uuidv4(),
          timestamp: new Date().toISOString(),
          dataConsumer: { id: "setu-client" },
          dataProvider: { id: provider },
          purpose: { description: "Insurance Eligibility Verification" },
          user: { id: "patient-id", idType: "AADHAAR", otp: "123456" }, // Mocked verification
          permission: {
            access: "READ",
            dateRange: {
              from: new Date().toISOString(),
              to: new Date(Date.now() + 86400000).toISOString()
            }
          }
        }
      }
    };

    try {
      const response = await axios.post(url, body, {
        headers: {
          'X-APISETU-APIKEY': this.apiKey,
          'X-APISETU-CLIENTID': this.clientId,
          'Content-Type': 'application/json'
        }
      });
      return response.data;
    } catch (error: any) {
      console.error('API Setu Error:', error.response?.data || error.message);
      throw new Error(`Failed to fetch insurance info: ${error.response?.data?.message || error.message}`);
    }
  }
}

