export class Movie {
  constructor({ id, title, genre, status, review, rating, mood }) {
    this.id = id;
    this.title = title;
    this.genre = genre;
    this.status = status;
    this.review = review;
    this.rating = rating ?? null;
    this.mood = mood ?? null;
  }
}
