import Anthropic from '@anthropic-ai/sdk';
import { SYSTEM_PROMPT, TOOLS } from '../constants/prompts';
import { executeToolCall } from './ToolHandlers';

// Maximum number of message turns to keep in memory.
// Each "turn" is one user + one assistant message.
const MAX_TURNS = 20;

export interface ConversationMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: Date;
}

class AIService {
  private client: Anthropic;
  private history: Anthropic.MessageParam[] = [];

  constructor() {
    const apiKey = process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error(
        'EXPO_PUBLIC_ANTHROPIC_API_KEY is not set. Copy .env.example to .env and add your key.',
      );
    }
    this.client = new Anthropic({ apiKey });
  }

  /**
   * Send a user message and get Aria's spoken response.
   * Handles multi-turn tool calls automatically.
   *
   * @param userText  Transcribed speech from the user.
   * @returns  Aria's final text response, ready to be passed to TTS.
   */
  async respond(userText: string): Promise<string> {
    // Add the new user message to history.
    this.history.push({ role: 'user', content: userText });

    // Trim old history to avoid ballooning context.
    if (this.history.length > MAX_TURNS * 2) {
      // Keep the first message (original context) + the most recent turns.
      this.history = this.history.slice(-MAX_TURNS * 2);
    }

    // Tool-use loop: keep calling Claude until it stops requesting tools.
    while (true) {
      const response = await this.client.messages.create({
        model: 'claude-opus-4-6',
        max_tokens: 1024,
        system: SYSTEM_PROMPT,
        tools: TOOLS,
        messages: this.history,
      });

      if (response.stop_reason === 'tool_use') {
        // Claude wants to call one or more tools.
        const toolResults: Anthropic.ToolResultBlockParam[] = [];

        for (const block of response.content) {
          if (block.type === 'tool_use') {
            let result: string;
            try {
              result = await executeToolCall(
                block.name,
                block.input as Record<string, unknown>,
              );
            } catch (err) {
              result = `Error running ${block.name}: ${err instanceof Error ? err.message : String(err)}`;
            }

            toolResults.push({
              type: 'tool_result',
              tool_use_id: block.id,
              content: result,
            });
          }
        }

        // Append Claude's tool-call turn and the results, then loop.
        this.history.push({ role: 'assistant', content: response.content });
        this.history.push({ role: 'user', content: toolResults });
        continue;
      }

      // Claude is done — extract the final text response.
      const textBlock = response.content.find((b) => b.type === 'text');
      const assistantText = textBlock?.type === 'text' ? textBlock.text : '';

      // Store the assistant reply in history.
      this.history.push({ role: 'assistant', content: assistantText });

      return assistantText;
    }
  }

  clearHistory(): void {
    this.history = [];
  }

  getHistory(): Anthropic.MessageParam[] {
    return [...this.history];
  }
}

// Export a singleton — one shared conversation with Aria per session.
export const aiService = new AIService();
