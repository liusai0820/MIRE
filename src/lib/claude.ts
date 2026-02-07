import { requireEnv } from "@/lib/env";

export type ClaudeMessage = {
  role: "user" | "assistant" | "system";
  content: string;
};

export const callClaude = async ({
  system,
  messages,
  maxTokens = 4096,
  temperature = 0.3,
}: {
  system?: string;
  messages: ClaudeMessage[];
  maxTokens?: number;
  temperature?: number;
}) => {
  const apiKey = requireEnv("OPENROUTER_API_KEY");
  const payloadMessages = system
    ? [{ role: "system", content: system }, ...messages]
    : messages;

  const response = await fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "HTTP-Referer": requireEnv("APP_BASE_URL"),
        "X-Title": "McKinsey Consultant SaaS",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        max_tokens: maxTokens,
        temperature,
        messages: payloadMessages,
      }),
    }
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`OpenRouter error: ${detail}`);
  }

  return response.json();
};
