import AsyncStorage from "@react-native-async-storage/async-storage";
import { env } from "../../config/env";

export interface MintRequest {
  walletId: string;
  walletAddress: string;
  usdcAmount: number;
}

export interface BurnRequest {
  walletId: string;
  walletAddress: string;
  usdStarAmount: number;
}

const getToken = async () => AsyncStorage.getItem("auth_token");

export const perenaService = {
  async mint(
    request: MintRequest,
  ): Promise<{ success: boolean; data?: { hash: string }; error?: string }> {
    const token = await getToken();
    if (!token) return { success: false, error: "Authentication required" };
    try {
      const res = await fetch(`${env.API_BASE_URL}/perena/mint`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(request),
      });
      const json = await res.json();
      const data = json?.data ?? json;
      return {
        success: res.ok,
        data: data?.hash ? { hash: data.hash } : undefined,
        error: json?.error ?? json?.message,
      };
    } catch (e) {
      return { success: false, error: "Failed to vest" };
    }
  },

  async getPortfolio(request: { wallet: string }): Promise<{
    success: boolean;
    data?: { earnings: number; usdStarBalance: number; netValue: number };
    error?: string;
  }> {
    const token = await getToken();
    if (!token) return { success: false, error: "Authentication required" };
    try {
      const res = await fetch(`${env.API_BASE_URL}/perena/portfolio`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(request),
      });
      const json = await res.json();
      const data = json?.data ?? json;
      return {
        success: res.ok,
        data: data
          ? {
              earnings: data.sourceData?.earnings ?? data.earnings ?? 0,
              usdStarBalance: data.usdStarBalance ?? 0,
              netValue: data.netValue ?? 0,
            }
          : undefined,
        error: json?.error ?? json?.message,
      };
    } catch (e) {
      return { success: false, error: "Failed to fetch portfolio" };
    }
  },

  async burn(
    request: BurnRequest,
  ): Promise<{ success: boolean; data?: { hash: string }; error?: string }> {
    const token = await getToken();
    if (!token) return { success: false, error: "Authentication required" };
    try {
      const res = await fetch(`${env.API_BASE_URL}/perena/burn`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(request),
      });
      const json = await res.json();
      const data = json?.data ?? json;
      return {
        success: res.ok,
        data: data?.hash ? { hash: data.hash } : undefined,
        error: json?.error ?? json?.message,
      };
    } catch (e) {
      return { success: false, error: "Failed to withdraw" };
    }
  },

  async getWeeklyYield(walletAddress: string): Promise<{
    success: boolean;
    data?: { yieldAmount: number };
    error?: string;
  }> {
    const token = await getToken();
    if (!token) return { success: false, error: "Authentication required" };
    try {
      const res = await fetch(
        `${env.API_BASE_URL}/perena/yield/weekly/${walletAddress}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        },
      );
      const json = await res.json();
      const data = json?.data ?? json;
      return {
        success: res.ok,
        data: {
          yieldAmount:
            typeof data === "number"
              ? data
              : (data?.yieldAmount ?? data?.weeklyUsdYield ?? data?.yield ?? 0),
        },
      };
    } catch (e) {
      return {
        success: false,
        data: { yieldAmount: 0 },
        error: "Failed to fetch weekly yield",
      };
    }
  },
};
