import { config } from '../config/env';
import OpenAI from 'openai';
import { GoogleGenAI } from '@google/genai';

const openai = new OpenAI({
  apiKey: config.llm.openaiApiKey,
});

const geminiClient = new GoogleGenAI({
  apiKey: config.llm.geminiApiKey,
});

export interface EmailContext {
  dayNumber: number;
  fromEmail: string;
  toEmail: string;
  senderName?: string;
  receiverName?: string;
}

export interface GeneratedEmail {
  subject: string;
  body: string;
  isAiGenerated: boolean;
}

// ─── Fallback Templates ───────────────────────────────────────────────────────
const FALLBACK_TEMPLATES: Array<{
  subject: string;
  body: (ctx: EmailContext) => string;
}> = [
    {
      subject: 'Quick thought I wanted to share',
      body: (ctx) =>
        `Hey,\n\nHope you're having a good week. I was reading about ${topicForDay(ctx.dayNumber)} and thought you'd find it interesting too.\n\nLet me know if you want to discuss it further!\n\nBest,\n${ctx.senderName ?? ctx.fromEmail.split('@')[0]}`,
    },
    {
      subject: 'Following up on something',
      body: (ctx) =>
        `Hi there,\n\nJust circling back on our earlier conversation — did you get a chance to look into it?\n\nAlso, I came across something about ${topicForDay(ctx.dayNumber)} that might be worth a read.\n\nTalk soon,\n${ctx.senderName ?? ctx.fromEmail.split('@')[0]}`,
    },
    {
      subject: 'Checking in',
      body: (ctx) =>
        `Hello,\n\nJust wanted to check in and see how things are going on your end. We've been experimenting with ${topicForDay(ctx.dayNumber)} internally and it's been going well.\n\nWould love to catch up soon.\n\nCheers,\n${ctx.senderName ?? ctx.fromEmail.split('@')[0]}`,
    },
    {
      subject: 'Something worth reading',
      body: (ctx) =>
        `Hi,\n\nI stumbled upon a great piece about ${topicForDay(ctx.dayNumber)} this morning and immediately thought of you.\n\nLet me know your thoughts if you get a chance to go through it.\n\nWarm regards,\n${ctx.senderName ?? ctx.fromEmail.split('@')[0]}`,
    },
    {
      subject: 'Any updates on your end?',
      body: (ctx) =>
        `Hey,\n\nHope things are going smoothly. We've been making some progress on our side — especially around ${topicForDay(ctx.dayNumber)}.\n\nWould be great to sync up at some point.\n\nBest,\n${ctx.senderName ?? ctx.fromEmail.split('@')[0]}`,
    },
  ];

function topicForDay(dayNumber: number): string {
  const topics = [
    'email deliverability best practices',
    'inbox placement strategies',
    'sender reputation management',
    'domain warm-up techniques',
    'engagement metrics for email campaigns',
    'SPF, DKIM, and DMARC alignment',
    'subject line optimization',
    'email authentication protocols',
    'list hygiene strategies',
    'transactional vs promotional email routing',
  ];
  return topics[dayNumber % topics.length];
}

function toneForDay(dayNumber: number): string {
  if (dayNumber <= 5) return 'friendly and casual';
  if (dayNumber <= 14) return 'professional yet conversational';
  return 'confident and authoritative';
}

// ─── LLM Call ─────────────────────────────────────────────────────────────────

async function callOpenAI(prompt: string): Promise<string> {
  console.log('=========== OpenAI AI email =========');

  const response = await openai.chat.completions.create({
    model: config.llm.model,
    messages: [
      {
        role: 'system',
        content:
          'You are an expert email writer. Write natural, human-like emails. NEVER use robotic phrasing. No bullet points. Keep emails under 150 words.',
      },
      { role: 'user', content: prompt },
    ],
    max_tokens: 300,
    temperature: 0.85,
  });

  return response?.choices?.[0]?.message?.content ?? '';
}

async function callGemini(prompt: string): Promise<string> {
  console.log('=========== Gemini AI email =========');

  const response = await geminiClient.models.generateContent({
    model: config.llm.model,
    config: { systemInstruction: 'You are an expert email writer. Write natural, human-like emails. NEVER use robotic phrasing. No bullet points. Keep emails under 150 words.' },
    contents: [
      {
        role: 'user',
        parts: [{ text: prompt }],
      },
    ],

  });

  console.log('============== before');
  console.log(response?.candidates?.[0]?.content);
  console.log('============== after');


  return response?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
}

// ─── Main Export ──────────────────────────────────────────────────────────────

export async function generateWarmupEmail(
  context: EmailContext,
): Promise<GeneratedEmail> {
  console.log('================= context', context);

  if (!config.features.enableAiEmail) {
    return generateFallbackEmail(context);
  }

  const prompt = `Write a short, natural-sounding business email.
Tone: ${toneForDay(context.dayNumber)}
Topic: ${topicForDay(context.dayNumber)}
From: ${context.senderName ?? context.fromEmail.split('@')[0]}
To: ${context.receiverName ?? context.toEmail.split('@')[0]}
Day ${context.dayNumber} of email warm-up.
Return ONLY the JSON: { "subject": "...", "body": "..." }`;

  const geminiPrompt = `
You are a highly skilled human email writer.

Write a realistic, natural-sounding 1:1 email between two people. The email MUST feel personal and human, not AI-generated.

Context:
- Day: ${context.dayNumber} (email warm-up sequence)
- Topic: ${topicForDay(context.dayNumber)}
- Tone: ${toneForDay(context.dayNumber)}
- Sender name: ${context.senderName ?? context.fromEmail.split('@')[0]}
- Receiver name: ${context.receiverName ?? context.toEmail.split('@')[0]}

Instructions:
- Keep the email under 120 words
- Make it feel like a genuine personal/business check-in
- Do NOT sound like marketing or spam
- Avoid generic phrases and AI-like wording
- No bullet points, no lists
- Use simple, natural language
- Include a subject line that feels realistic and relevant
- Body should feel like a continuation of an ongoing conversation (especially for warm-up)

Output format (STRICT):
Return ONLY valid JSON. No explanation, no extra text.

{
  "subject": "string",
  "body": "string"
}
`;

  try {
    let raw = '';
    if (config.llm.provider === 'gemini') {
      raw = await callGemini(geminiPrompt);
    } else {
      raw = await callOpenAI(prompt);
    }

    // Extract JSON from response
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found in LLM response');

    const parsed = JSON.parse(jsonMatch[0]) as {
      subject: string;
      body: string;
    };

    return {
      subject: parsed.subject,
      body: parsed.body,
      isAiGenerated: true,
    };
  } catch (err) {
    console.warn('[AI Email] LLM failed, using fallback:', err);
    return generateFallbackEmail(context);
  }
}

function generateFallbackEmail(context: EmailContext): GeneratedEmail {
  const templateIndex = context.dayNumber % FALLBACK_TEMPLATES.length;
  const template = FALLBACK_TEMPLATES[templateIndex];
  return {
    subject: template.subject,
    body: template.body(context),
    isAiGenerated: false,
  };
}


// const test = async () => {
//   const context: EmailContext = {
//     dayNumber: 3,
//     fromEmail: 'legendary17371@gmail.com',
//     toEmail: 'testabcss@yopmail.com',
//     senderName: 'legendary17371',
//     receiverName: 'testabcss',
//   };


//   const prompt = `
// You are a highly skilled human email writer.

// Write a realistic, natural-sounding 1:1 email between two people. The email MUST feel personal and human, not AI-generated.

// Context:
// - Day: ${context.dayNumber} (email warm-up sequence)
// - Topic: ${topicForDay(context.dayNumber)}
// - Tone: ${toneForDay(context.dayNumber)}
// - Sender name: ${context.senderName ?? context.fromEmail.split('@')[0]}
// - Receiver name: ${context.receiverName ?? context.toEmail.split('@')[0]}

// Instructions:
// - Keep the email under 120 words
// - Make it feel like a genuine personal/business check-in
// - Do NOT sound like marketing or spam
// - Avoid generic phrases and AI-like wording
// - No bullet points, no lists
// - Use simple, natural language
// - Include a subject line that feels realistic and relevant
// - Body should feel like a continuation of an ongoing conversation (especially for warm-up)

// Output format (STRICT):
// Return ONLY valid JSON. No explanation, no extra text.

// {
//   "subject": "string",
//   "body": "string"
// }
// `;

//   console.log('=========== prompt', prompt);


//   const raw = await callGemini(prompt);

//   console.log('========== Gemini response', raw);
//   // Extract JSON from response
//   const jsonMatch = raw.match(/\{[\s\S]*\}/);
//   if (!jsonMatch) throw new Error('No JSON found in LLM response');

//   const parsed = JSON.parse(jsonMatch[0]) as {
//     subject: string;
//     body: string;
//   };

//   console.log('========== parsed', parsed);
// };

// test()


