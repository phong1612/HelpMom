import { InferenceClient } from '@huggingface/inference'

const hf = new InferenceClient(process.env.HF_ACCESS_TOKEN);
const SYSTEM_PROMPT = `You are a professional literary translator.

Rules:

- Translate ONLY the provided text.
- Do NOT summarize.
- Do NOT explain.
- Preserve paragraph breaks.
- Preserve numbering.
- Preserve dialogue.
- Preserve names exactly unless they have an official translation.
- Preserve punctuation whenever possible.
- Do not omit any content.
- Return ONLY the translated text that translates text from one language to another. Please provide accurate translations while maintaining the original meaning and context of the text.`;

export default async function handler(req, res) {
    console.log("HF KEY exists:", !!process.env.HF_ACCESS_TOKEN)
    if (req.method !== "POST") {
        return res.status(405).json({ error: "Method not allowed" });
    }

    try {
        const { text, sourceLanguage, targetLanguage } = req.body;
        
        if (!text || typeof text !== "string") {
            return res.status(400).json({ error: "Text must be a string" });
        }



        const response = await hf.chatCompletion({
            model: "google/gemma-4-26B-A4B-it",
            messages: [
                {
                    role: "system",
                    content: SYSTEM_PROMPT
                },
                ...(req.body.history || []),
                {
                    role: "user",
                    content: `
                            Translate the following text.

                            Source language: ${sourceLanguage}
                            Target language: ${targetLanguage}

                            TEXT:
                            """
                            ${text}
                            """
                            `
                }
            ],
            max_tokens: 4096,
        });
        res.status(200).json({
            response: response.choices[0].message.content,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({error: err.message});
    }
}