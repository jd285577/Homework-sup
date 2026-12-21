interface DogApiResponse {
  type: "success" | "unavailable" | "invalid_response";
  imageUrl?: string;
  reason?: string;
  status?: number;
}

export const dogApiClient = {
  async getRandomDogImage(): Promise<DogApiResponse> {
    let response: Response;
    try {
      response = await fetch("https://dog.ceo/api/breeds/image/random");
    } catch {
      return { type: "unavailable", reason: "network_error" };
    }

    let data: any;
    try {
      data = await response.json();
    } catch {
      return { type: "invalid_response", status: response.status };
    }

    if (!response.ok || data?.status !== "success") {
      return { type: "unavailable", status: response.status };
    }

    if (typeof data.message !== "string" || !data.message.trim()) {
      return { type: "invalid_response", status: response.status };
    }

    return { type: "success", imageUrl: data.message.trim() };
  },
};
