import Anthropic from "@anthropic-ai/sdk";
import { retrieve } from "./retrieve-embed.js";

const client = new Anthropic();

const SYSTEM_PROMPT = `You answer questions about a store's return policy.
Use ONLY the policy excerpts provided in the user message.
If the excerpts do not contain the answer, reply exactly: "I don't know based on the policy."
Do not use outside knowledge and do not guess.
Keep the answer short and clear.`;

export async function ask(question) {
  const chunks = await retrieve(question);

  const context = chunks
    .map((c) => `[Section ${c.title}]\n${c.text}`)
    .join("\n\n");

  const response = await client.messages.create({
    model: "claude-sonnet-5-5",
    max_tokens: 500,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `Policy excerpts:\n${context}\n\nQuestion: ${question}`,
      },
    ],
  });

  return {
    answer: response.content.find((block) => block.type === "text")?.text ?? "",
    sources: chunks.map((c) => c.title),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const question = process.argv[2] ?? "Can I return swimwear?";
  const { answer, sources } = await ask(question);
  console.log("Question:", question);
  console.log("Answer:", answer);
  console.log("Sources:", sources.join(" | "));
}