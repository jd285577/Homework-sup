
import { convertCurrencyUseCase } from "../application/convert-currency-use-case.ts";
import { checkWeatherUseCase } from "../application/weather-use-case.ts";
import { getJokeUseCase } from "../application/joke-use-case.ts";
import { getDogUseCase } from "../application/dog-use-case.ts";
import { requestHelpUseCase } from "../application/request-help-use-case.ts";
import { startBotUseCase } from "../application/start-bot-use-case.ts";

export interface TelegramUpdate {
  message?: {
    chat: {
      id: number;
    };
    from?: {
      first_name?: string;
    };
    text?: string;
  };
}

export interface ParsedCommand {
  command?: string;
  args: string[];
}

export const parseTelegramCommand = (
  text: string | undefined,
): ParsedCommand => {
  if (!text) {
    return { args: [] };
  }

  const [rawCommand, ...args] = text.trim().split(/\s+/);

  if (!rawCommand?.startsWith("/")) {
    return { args: [] };
  }

  const command = rawCommand
    .slice(1)
    .replace(/@[\w]+$/, "")
    .toLowerCase();

  if (!command) {
    return { args: [] };
  }

  return {
    command,
    args,
  };
};

type CommandHandler = (args: string[], chatId: number, firstName?: string) => Promise<void>;

// Command mapping для масштабируемости
const commandHandlers: Record<string, CommandHandler> = {
  start: async (_, chatId, firstName) => {
    await startBotUseCase.execute({ chatId, firstName });
  },

  convert: async (args, chatId) => {
    await convertCurrencyUseCase.execute({
      chatId,
      amountText: args[0],
      base: args[1],
      quote: args[2],
      parameterCount: args.length,
    });
  },

  weather: async (args, chatId) => {
    await checkWeatherUseCase.execute({
      chatId,
      city: args.join(" ") || undefined,
    });
  },

  joke: async (args, chatId) => {
    await getJokeUseCase.execute({
      chatId,
      category: args[0],
      parameterCount: args.length,
    });
  },

  dog: async (_, chatId) => {
    await getDogUseCase.execute({ chatId });
  },
};

export const handleTelegramUpdate = async (
  update: TelegramUpdate,
): Promise<void> => {
  const message = update.message;

  if (!message) return;

  const chatId = message.chat.id;
  const firstName = message.from?.first_name;

  const { command, args } = parseTelegramCommand(message.text);

  const handler = command ? commandHandlers[command] : undefined;

  if (handler) {
    console.log('Вызвана каоманда: ', command);
    await handler(args, chatId, firstName);
  } else {
    await requestHelpUseCase.execute({ chatId });
  }
};


