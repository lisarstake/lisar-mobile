/**
 * Ramp API Service
 * Real implementation for ramp operations (React Native)
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  RampApiResponse,
  OrderData,
  CreateBuyOrderRequest,
  CreateSellOrderRequest,
  RAMP_CONFIG,
  BankInfo,
  BankLookupRequest,
  AccountLookupResponse,
} from "./types";

export class RampService {
  private baseUrl: string;
  private timeout: number;
  private apiKey: string;

  constructor() {
    this.baseUrl = RAMP_CONFIG.baseUrl;
    this.timeout = RAMP_CONFIG.timeout;
    this.apiKey = RAMP_CONFIG.apiKey;
  }

  private async getStoredToken(): Promise<string | null> {
    return AsyncStorage.getItem("auth_token");
  }

  private getHeaders(): Record<string, string> {
    return {
      "Content-Type": "application/json",
      "x-api-key": this.apiKey,
    };
  }

  // Create buy order (Fiat to Crypto)
  async createBuyOrder(
    request: CreateBuyOrderRequest,
  ): Promise<RampApiResponse<OrderData>> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(`${this.baseUrl}/orders/buy`, {
        method: "POST",
        headers: this.getHeaders(),
        body: JSON.stringify(request),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: {
            message: data?.error?.message || "Failed to create buy order",
          },
        };
      }

      return {
        success: true,
        data: data.data,
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.message || "Failed to create buy order",
        },
      };
    }
  }

  // Create sell order (Crypto to Fiat)
  async createSellOrder(
    request: CreateSellOrderRequest,
  ): Promise<RampApiResponse<OrderData>> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(`${this.baseUrl}/orders/sell`, {
        method: "POST",
        headers: this.getHeaders(),
        body: JSON.stringify(request),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: {
            message: data?.error?.message || "Failed to create sell order",
          },
        };
      }

      return {
        success: true,
        data: data.data,
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.message || "Failed to create sell order",
        },
      };
    }
  }

  // Get order by ID
  async getOrder(orderId: string): Promise<RampApiResponse<OrderData>> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(`${this.baseUrl}/orders/${orderId}`, {
        method: "GET",
        headers: this.getHeaders(),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: {
            message: data?.error?.message || "Failed to fetch order",
          },
        };
      }

      return {
        success: true,
        data: data.data,
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.message || "Failed to fetch order",
        },
      };
    }
  }

  // Get supported banks
  async getBanks(): Promise<RampApiResponse<BankInfo[]>> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(`${this.baseUrl}/accounts/banks`, {
        method: "GET",
        headers: this.getHeaders(),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: {
            message: data?.error?.message || "Failed to fetch banks",
          },
        };
      }

      return {
        success: true,
        data: data.data,
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.message || "Failed to fetch banks",
        },
      };
    }
  }

  // Lookup account name by account number and bank code
  async lookupAccount(
    request: BankLookupRequest,
  ): Promise<RampApiResponse<AccountLookupResponse>> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(`${this.baseUrl}/accounts/bank/lookup`, {
        method: "POST",
        headers: this.getHeaders(),
        body: JSON.stringify(request),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: {
            message: data?.error?.message || "Failed to lookup account",
          },
        };
      }

      return {
        success: true,
        data: data.data,
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.message || "Failed to lookup account",
        },
      };
    }
  }
}
