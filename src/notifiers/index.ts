import type { CustomerLead, PeepersConfig } from '../types.js';
import { sendDiscordNotification } from './discord.js';
import { sendSlackNotification } from './slack.js';
import { sendTelegramNotification } from './telegram.js';
import { sendGenericWebhook } from './webhook.js';

export async function dispatchNotifications(
  leads: CustomerLead[],
  config: PeepersConfig,
  logger: (msg: string) => void
): Promise<number> {
  const eligible = leads.filter((l) => l.score >= config.notifications.minScore);
  if (eligible.length === 0) return 0;

  const env = process.env;
  const discordUrl = config.notifications.discordWebhookEnv
    ? env[config.notifications.discordWebhookEnv]
    : undefined;
  const slackUrl = config.notifications.slackWebhookEnv
    ? env[config.notifications.slackWebhookEnv]
    : undefined;
  const tgToken = config.notifications.telegramBotTokenEnv
    ? env[config.notifications.telegramBotTokenEnv]
    : undefined;
  const tgChatId = config.notifications.telegramChatIdEnv
    ? env[config.notifications.telegramChatIdEnv]
    : undefined;
  const genericUrl = config.notifications.genericWebhookEnv
    ? env[config.notifications.genericWebhookEnv]
    : undefined;

  let deliveredChannels = 0;

  if (discordUrl) {
    try {
      await sendDiscordNotification(discordUrl, eligible, config.profile.expertise);
      logger(`[notify] Sent ${eligible.length} customer lead(s) to Discord.`);
      deliveredChannels++;
    } catch (err) {
      logger(`[notify] Discord error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  if (slackUrl) {
    try {
      await sendSlackNotification(slackUrl, eligible, config.profile.expertise);
      logger(`[notify] Sent ${eligible.length} customer lead(s) to Slack.`);
      deliveredChannels++;
    } catch (err) {
      logger(`[notify] Slack error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  if (tgToken && tgChatId) {
    try {
      await sendTelegramNotification(tgToken, tgChatId, eligible, config.profile.expertise);
      logger(`[notify] Sent ${eligible.length} customer lead(s) to Telegram.`);
      deliveredChannels++;
    } catch (err) {
      logger(`[notify] Telegram error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  if (genericUrl) {
    try {
      await sendGenericWebhook(genericUrl, eligible, config.profile.expertise);
      logger(`[notify] Sent ${eligible.length} customer lead(s) to custom webhook.`);
      deliveredChannels++;
    } catch (err) {
      logger(`[notify] Generic webhook error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  return deliveredChannels > 0 ? eligible.length : 0;
}
