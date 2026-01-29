import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function analyzeMessage(message: string) {
  console.log("🔑 API key exists:", !!process.env.OPENAI_API_KEY);

  const response = await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: "You are a helpful assistant." },
      { role: "user", content: message }
    ],
  });

  return response.choices[0].message.content;
}
