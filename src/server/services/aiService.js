import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { Ollama } from "ollama";

const ollama = new Ollama({
  host: process.env.OLLAMA_ENDPOINT || "http://localhost:11434",
});

const MODEL = process.env.OLLAMA_CHAT_MODEL || "qwen3:4b-instruct";

// Надійне визначення шляху до Prompts/ai1-system.txt відносно папки server
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const promptPath = path.join(__dirname, "..", "Prompts", "ai1-system.txt");
const ai1SystemPrompt = fs.readFileSync(promptPath, "utf-8");

export async function askAi(instructions, userText) {
  const response = await ollama.chat({
    model: MODEL,
    messages: [
      { role: "system", content: instructions },
      { role: "user", content: userText },
    ],
  });

  return response.message.content;
}

// Функція для перевірки системного промпту AI-1 (Крок 5)
export async function testAi1Prompt(reviewText) {
  return await askAi(ai1SystemPrompt, reviewText);
}