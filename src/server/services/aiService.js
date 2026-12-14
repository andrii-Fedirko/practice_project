import { Ollama } from 'ollama';

const ollama = new Ollama({
  host: process.env.OLLAMA_ENDPOINT || 'http://localhost:11434',
});

const MODEL = process.env.OLLAMA_CHAT_MODEL || 'qwen3:4b-instruct';

export async function askAi(instructions, userText) {
  const response = await ollama.chat({
    model: MODEL,
    messages: [
      { role: 'system', content: instructions },
      { role: 'user', content: userText },
    ],
  });

  return response.message.content;
}