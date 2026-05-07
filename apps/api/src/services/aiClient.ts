import { config } from "../config";
import { logger } from "../lib/logger";

export interface AiSummary {
  summary: string;
  confidence: number;
  keywords: string[];
}

export interface AiSentiment {
  label: "positive" | "neutral" | "negative";
  score: number;
}

async function aiFetch<T>(path: string, body?: unknown, init?: RequestInit): Promise<T | null> {
  const url = `${config.aiServiceUrl}${path}`;
  try {
    const resp = await fetch(url, {
      method: body ? "POST" : "GET",
      headers: { "content-type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      ...init,
    });
    if (!resp.ok) {
      logger.warn({ url, status: resp.status }, "AI service returned error");
      return null;
    }
    return (await resp.json()) as T;
  } catch (err) {
    logger.warn({ url, err: (err as Error).message }, "AI service unreachable");
    return null;
  }
}

export async function summarizeMarket(input: {
  title: string;
  description: string;
}): Promise<AiSummary | null> {
  return aiFetch<AiSummary>("/summarize-market", input);
}

export async function analyzeSentiment(text: string): Promise<AiSentiment | null> {
  return aiFetch<AiSentiment>("/sentiment", { text });
}

export async function extractKeywords(text: string): Promise<{ keywords: string[] } | null> {
  return aiFetch<{ keywords: string[] }>("/keywords", { text });
}

export async function probabilityHint(input: {
  title: string;
  description: string;
}): Promise<{ probability: number; rationale: string } | null> {
  return aiFetch<{ probability: number; rationale: string }>("/probability", input);
}
