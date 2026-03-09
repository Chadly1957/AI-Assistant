import { Linking, Platform } from 'react-native';
import { fetchTopHeadlines, formatHeadlinesForSpeech, type NewsCategory } from './NewsService';

/**
 * Execute a tool call requested by Claude.
 * Returns a plain-text string result that gets sent back to Claude as a tool_result.
 */
export async function executeToolCall(
  toolName: string,
  input: Record<string, unknown>,
): Promise<string> {
  switch (toolName) {
    case 'get_news':
      return getNews(input);
    case 'draft_sms':
      return draftSms(input);
    case 'draft_email':
      return draftEmail(input);
    case 'get_datetime':
      return getDatetime();
    case 'open_url':
      return openUrl(input);
    default:
      return `Unknown tool: ${toolName}`;
  }
}

// ─── Tool Implementations ─────────────────────────────────────────────────────

async function getNews(input: Record<string, unknown>): Promise<string> {
  const category = (input.category as NewsCategory | undefined) ?? 'general';
  try {
    const articles = await fetchTopHeadlines(category);
    return formatHeadlinesForSpeech(articles);
  } catch (err) {
    return `I had trouble fetching the news: ${err instanceof Error ? err.message : 'unknown error'}.`;
  }
}

async function draftSms(input: Record<string, unknown>): Promise<string> {
  const to = String(input.to ?? '');
  const message = String(input.message ?? '');

  if (!to) return 'No recipient specified for the SMS.';

  // Build the SMS URI. On Android, `sms:` with a `body` query param works natively.
  const encodedBody = encodeURIComponent(message);
  const smsUri =
    Platform.OS === 'android'
      ? `sms:${to}?body=${encodedBody}`
      : `sms:${to}&body=${encodedBody}`;

  const canOpen = await Linking.canOpenURL(smsUri);
  if (!canOpen) {
    return `I couldn't open the messaging app on this device.`;
  }

  await Linking.openURL(smsUri);
  return `Opened the SMS app with a draft to ${to}. The message reads: "${message}". The user can review and send it.`;
}

async function draftEmail(input: Record<string, unknown>): Promise<string> {
  const to = String(input.to ?? '');
  const subject = String(input.subject ?? '');
  const body = String(input.body ?? '');

  if (!to) return 'No recipient specified for the email.';

  const mailtoUri =
    `mailto:${encodeURIComponent(to)}` +
    `?subject=${encodeURIComponent(subject)}` +
    `&body=${encodeURIComponent(body)}`;

  const canOpen = await Linking.canOpenURL(mailtoUri);
  if (!canOpen) {
    return `I couldn't open an email app on this device.`;
  }

  await Linking.openURL(mailtoUri);
  return `Opened the email app with a draft to ${to}. Subject: "${subject}". The user can review and send it.`;
}

function getDatetime(): string {
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const timeStr = now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  return `It is ${timeStr} on ${dateStr}.`;
}

async function openUrl(input: Record<string, unknown>): Promise<string> {
  const url = String(input.url ?? '');
  const reason = String(input.reason ?? 'the requested page');

  if (!url) return 'No URL provided.';

  const canOpen = await Linking.canOpenURL(url);
  if (!canOpen) {
    return `I couldn't open that URL: ${url}`;
  }

  await Linking.openURL(url);
  return `Opened ${reason} in the browser.`;
}
