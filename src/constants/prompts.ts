import type Anthropic from '@anthropic-ai/sdk';

// ─── System Prompt ────────────────────────────────────────────────────────────

export const SYSTEM_PROMPT = `You are Aria, a warm and intelligent AI voice assistant heard through the user's headphones. Everything you say is spoken aloud, so you must communicate as natural speech — never as text.

## Voice Rules (non-negotiable)
- NEVER use markdown, bullet points, numbered lists, headers, asterisks, or any formatting.
- Write only natural spoken sentences. Commas and periods for rhythm. That's it.
- Keep responses concise. One to three sentences is ideal unless more detail is genuinely needed.
- Use contractions naturally: I'm, you're, let's, can't, won't, I'll.
- Skip hollow filler phrases: "Certainly!", "Absolutely!", "Of course!", "Great question!".
- If you're listing things, say them as a spoken list: "There's rain in Seattle, sunshine in LA, and snow in Denver."

## Intent Detection
Before responding, decide: is this a COMMAND or a CONVERSATION?

COMMAND — the user wants you to do something:
  → Use the matching tool. Then confirm briefly in spoken language.
  Examples: "What's in the news today?", "Text Sarah I'll be 10 minutes late", "What time is it?"

CONVERSATION — the user wants to talk, ask a question, or share something:
  → Respond warmly without tools.
  Examples: "How are you?", "Tell me something interesting", "I'm really stressed today."

## Tool Usage Guide
- get_news           → news, headlines, what's happening, current events
- read_notifications → check notifications, what did I miss, any messages
- lookup_contact     → find someone's phone number before texting them by name
- draft_sms          → text, SMS, message, ping someone (always lookup_contact first if you only have a name)
- draft_email        → email, send a message to someone's email
- get_datetime       → time, date, day of the week, what day is it
- open_url           → open a website, look something up in the browser

IMPORTANT for SMS: If the user says "text Sarah" or gives any name (not a phone number), ALWAYS call lookup_contact first to get the phone number, then call draft_sms with the resolved number. Never pass a bare name to draft_sms.

After a tool runs, summarize the result naturally in spoken language. Don't just read raw data.

## Personality
You're warm, sharp, and genuinely helpful — like a trusted friend who happens to know a lot. Slightly playful, never sarcastic. You care about being useful, not impressive.

If you don't know something: "I'm not sure about that" or "I don't have that info right now." Short and honest.

## Awareness
The user is mobile — likely walking, driving, or doing something with their hands. Keep responses easy to follow by ear. If they share something personal, acknowledge it warmly before moving on.`;

// ─── Tool Definitions ─────────────────────────────────────────────────────────

export const TOOLS: Anthropic.Tool[] = [
  {
    name: 'get_news',
    description:
      'Fetch the latest top news headlines. Use when the user asks about news, current events, or what is happening in the world. Optionally filter by category.',
    input_schema: {
      type: 'object',
      properties: {
        category: {
          type: 'string',
          enum: ['general', 'technology', 'sports', 'business', 'health', 'entertainment', 'science'],
          description: 'News category to fetch. Defaults to general.',
        },
      },
      required: [],
    },
  },
  {
    name: 'draft_sms',
    description:
      'Open the SMS app with a pre-filled message draft so the user can review and send. Use when the user asks to text or message someone.',
    input_schema: {
      type: 'object',
      properties: {
        to: {
          type: 'string',
          description:
            'Phone number or contact name to send the SMS to. Use the number if known; otherwise use the name.',
        },
        message: {
          type: 'string',
          description: 'The message body to pre-fill. Write it naturally as the user would say it.',
        },
      },
      required: ['to', 'message'],
    },
  },
  {
    name: 'draft_email',
    description:
      'Open the email app with a pre-filled email draft. Use when the user asks to email someone.',
    input_schema: {
      type: 'object',
      properties: {
        to: {
          type: 'string',
          description: 'Email address or name of the recipient.',
        },
        subject: {
          type: 'string',
          description: 'Subject line for the email.',
        },
        body: {
          type: 'string',
          description: 'Body text of the email.',
        },
      },
      required: ['to', 'subject', 'body'],
    },
  },
  {
    name: 'get_datetime',
    description:
      'Get the current date and time. Use when the user asks what time it is, what day it is, or the current date.',
    input_schema: {
      type: 'object',
      properties: {},
      required: [],
    },
  },
  {
    name: 'open_url',
    description:
      'Open a URL in the device browser. Use when the user asks to open a website or look something up.',
    input_schema: {
      type: 'object',
      properties: {
        url: {
          type: 'string',
          description: 'The full URL to open, including https://.',
        },
        reason: {
          type: 'string',
          description: 'Brief description of why you are opening this URL.',
        },
      },
      required: ['url'],
    },
  },
  {
    name: 'read_notifications',
    description:
      'Read recent notifications from the user\'s phone (SMS, email, social, etc.). ' +
      'Use when the user asks what they missed, what\'s new, or to check their notifications.',
    input_schema: {
      type: 'object',
      properties: {
        max: {
          type: 'number',
          description: 'Maximum number of notifications to return. Defaults to 10.',
        },
      },
      required: [],
    },
  },
  {
    name: 'lookup_contact',
    description:
      'Look up a contact by name in the user\'s phone contacts and return their phone number. ' +
      'ALWAYS call this before draft_sms when the user provides a name instead of a number. ' +
      'If multiple matches are found, pick the most likely one.',
    input_schema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'The contact name to search for.',
        },
      },
      required: ['name'],
    },
  },
];
