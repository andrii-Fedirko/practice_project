export const validStatuses = ["хочу подивитися", "переглянуто"];
const validMoods = ["positive", "neutral", "negative"];

export function validateMovieInput(movieInput) {
  if (!movieInput || typeof movieInput !== "object" || Array.isArray(movieInput)) {
    return "Тіло запиту має бути об’єктом із даними фільму.";
  }

  if (
    typeof movieInput.title !== "string" ||
    movieInput.title.trim() === ""
  ) {
    return "Поле title обов’язкове.";
  }

  if (!validStatuses.includes(movieInput.status)) {
    return 'Поле status має бути "хочу подивитися" або "переглянуто".';
  }

  if (
    movieInput.rating !== undefined &&
    movieInput.rating !== null &&
    movieInput.rating !== "" &&
    ((typeof movieInput.rating !== "number" &&
      typeof movieInput.rating !== "string") ||
      !Number.isInteger(Number(movieInput.rating)) ||
      Number(movieInput.rating) < 1 ||
      Number(movieInput.rating) > 5)
  ) {
    return "Поле rating має бути цілим числом від 1 до 5.";
  }

  if (
    movieInput.mood !== undefined &&
    movieInput.mood !== null &&
    movieInput.mood !== "" &&
    !validMoods.includes(movieInput.mood)
  ) {
    return 'Поле mood має бути "positive", "neutral" або "negative".';
  }

  return null;
}

export function normalizeMovieInput(movieInput) {
  const parsedRating = Number(movieInput.rating);

  return {
    title: movieInput.title.trim(),
    genre: typeof movieInput.genre === "string" ? movieInput.genre.trim() : "",
    status: movieInput.status,
    review: typeof movieInput.review === "string" ? movieInput.review.trim() : "",
    rating:
      Number.isInteger(parsedRating) && parsedRating >= 1 && parsedRating <= 5
        ? parsedRating
        : null,
    mood: validMoods.includes(movieInput.mood) ? movieInput.mood : null,
  };
}
