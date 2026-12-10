const validStatuses = ["хочу подивитися", "переглянуто"];

export function validateMovieInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return "Тіло запиту має бути об’єктом із даними фільму.";
  }

  if (typeof input.title !== "string" || input.title.trim() === "") {
    return "Поле title обов’язкове.";
  }

  if (!validStatuses.includes(input.status)) {
    return 'Поле status має бути "хочу подивитися" або "переглянуто".';
  }

  return null;
}
