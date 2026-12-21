interface JokeData {
  type: "single" | "twopart";
  joke?: string;
  setup?: string;
  delivery?: string;
}

interface JokeSuccessParams {
  joke: JokeData;
}

interface JokeCategoryNotFoundParams {
  category: string;
}

export const jokePresenter = {
  jokeSuccess({ joke }: JokeSuccessParams): string {
    if (joke.type === "twopart") {
      return `😄 ${joke.setup}\n\n${joke.delivery}`;
    }

    return `😄 ${joke.joke}`;
  },

  invalidJokeRequest(): string {
    return "🤔 Не понял запрос.\nФормат: /joke или /joke <категория>\nНапример: /joke programming";
  },

  jokeCategoryNotFound({ category }: JokeCategoryNotFoundParams): string {
    return `❌ Не нашёл шуток в категории «${category}».\nФормат: /joke или /joke <категория>\nНапример: /joke programming`;
  },

  jokeUnavailable(): string {
    return "⚠️ Сервис шуток сейчас недоступен, попробуй позже.";
  },
};
