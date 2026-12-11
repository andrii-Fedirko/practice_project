const validStatuses = ["хочу подивитися", "переглянуто"];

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

  return null;
}
