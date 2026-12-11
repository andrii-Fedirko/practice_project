import { useEffect, useMemo, useState } from 'react'
import './App.css'
import { filterMoviesByStatus } from './utils/filterMovies.js'
import { sortMoviesByTitle } from './utils/sortMovies.js'

const initialMovie = {
  title: '',
  genre: '',
  status: 'хочу подивитися',
  review: '',
}

function App() {
  const [movieDraft, setMovieDraft] = useState(initialMovie)
  const [movies, setMovies] = useState([])
  const [formError, setFormError] = useState('')
  const [success, setSuccess] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoadingMovies, setIsLoadingMovies] = useState(true)
  const [movieListError, setMovieListError] = useState('')
  const [listRefresh, setListRefresh] = useState(0)
  const [statusFilter, setStatusFilter] = useState('all')
  const [editingMovie, setEditingMovie] = useState(null)
  const [editError, setEditError] = useState('')
  const [isSavingEdit, setIsSavingEdit] = useState(false)
  const [deleteError, setDeleteError] = useState(null)
  const [deletingMovieId, setDeletingMovieId] = useState(null)

  useEffect(() => {
    let isCurrentRequest = true

    async function loadMovies() {
      try {
        const movieListResponse = await fetch('/api/movies')
        const movieRecords = await movieListResponse.json()

        if (!movieListResponse.ok) {
          throw new Error(movieRecords.error || 'Не вдалося завантажити записи.')
        }
        if (!Array.isArray(movieRecords)) {
          throw new Error('Сервер повернув некоректний список записів.')
        }

        if (isCurrentRequest) {
          setMovies(movieRecords)
        }
      } catch (requestError) {
        if (isCurrentRequest) {
          setMovieListError(
            requestError instanceof Error
              ? requestError.message
              : 'Не вдалося завантажити записи.',
          )
        }
      } finally {
        if (isCurrentRequest) {
          setIsLoadingMovies(false)
        }
      }
    }

    loadMovies()
    return () => {
      isCurrentRequest = false
    }
  }, [listRefresh])

  function handleMovieFieldChange(changeEvent) {
    const { name, value } = changeEvent.target
    setMovieDraft((currentMovie) => ({ ...currentMovie, [name]: value }))
    setFormError('')
    setSuccess('')
  }

  function startEditing(savedMovie) {
    setEditingMovie({ ...savedMovie })
    setEditError('')
  }

  function handleEditFieldChange(changeEvent) {
    const { name, value } = changeEvent.target
    setEditingMovie((currentMovie) => ({
      ...currentMovie,
      [name]: value,
    }))
    setEditError('')
  }

  async function handleEditSubmit(submitEvent) {
    submitEvent.preventDefault()
    if (!editingMovie) {
      return
    }

    setEditError('')
    setIsSavingEdit(true)

    try {
      const updateResponse = await fetch(
        `/api/movies/${encodeURIComponent(editingMovie.id)}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(editingMovie),
        },
      )
      const updatedMovie = await updateResponse.json()

      if (!updateResponse.ok) {
        setEditError(updatedMovie.error || 'Не вдалося зберегти зміни.')
        return
      }

      setMovies((currentMovies) =>
        currentMovies.map((currentMovie) =>
          String(currentMovie.id) === String(updatedMovie.id)
            ? updatedMovie
            : currentMovie,
        ),
      )
      setEditingMovie(null)
    } catch {
      setEditError('Не вдалося зв’язатися із сервером. Спробуйте ще раз.')
    } finally {
      setIsSavingEdit(false)
    }
  }

  async function handleDelete(savedMovie) {
    if (!window.confirm(`Видалити «${savedMovie.title}» зі списку?`)) {
      return
    }

    setDeleteError(null)
    setDeletingMovieId(savedMovie.id)

    try {
      const deleteResponse = await fetch(
        `/api/movies/${encodeURIComponent(savedMovie.id)}`,
        { method: 'DELETE' },
      )
      const deleteResult = await deleteResponse.json()

      if (!deleteResponse.ok) {
        setDeleteError({
          id: savedMovie.id,
          message: deleteResult.error || 'Не вдалося видалити запис.',
        })
        return
      }

      setMovies((currentMovies) =>
        currentMovies.filter(
          (currentMovie) =>
            String(currentMovie.id) !== String(savedMovie.id),
        ),
      )
      if (String(editingMovie?.id) === String(savedMovie.id)) {
        setEditingMovie(null)
        setEditError('')
      }
    } catch {
      setDeleteError({
        id: savedMovie.id,
        message: 'Не вдалося зв’язатися із сервером. Запис не видалено.',
      })
    } finally {
      setDeletingMovieId(null)
    }
  }

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault()
    setFormError('')
    setSuccess('')
    setIsSubmitting(true)

    try {
      const createResponse = await fetch('/api/movies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(movieDraft),
      })
      const createdMovie = await createResponse.json()

      if (!createResponse.ok) {
        setFormError(createdMovie.error || 'Не вдалося зберегти запис.')
        return
      }

      setMovieDraft(initialMovie)
      setSuccess(`Запис «${createdMovie.title}» успішно додано.`)
      setIsLoadingMovies(true)
      setMovieListError('')
      setListRefresh((currentRefresh) => currentRefresh + 1)
    } catch {
      setFormError('Не вдалося зв’язатися із сервером. Спробуйте ще раз.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const sortedMovies = useMemo(
    () => sortMoviesByTitle(filterMoviesByStatus(movies, statusFilter)),
    [movies, statusFilter],
  )

  function retryMovieListLoad() {
    setIsLoadingMovies(true)
    setMovieListError('')
    setListRefresh((currentRefresh) => currentRefresh + 1)
  }

  return (
    <main className="app-shell">
      <header className="page-heading">
        <p className="eyebrow">WATCHLOG</p>
        <h1>Додати фільм або серіал</h1>
        <p>Збережіть назву, жанр, статус перегляду та власний відгук.</p>
      </header>

      <form className="movie-form" onSubmit={handleSubmit} noValidate>
        <label className="field">
          Назва <span aria-hidden="true">*</span>
          <input
            type="text"
            name="title"
            value={movieDraft.title}
            onChange={handleMovieFieldChange}
            aria-required="true"
            autoComplete="off"
          />
        </label>

        <label className="field">
          Жанр
          <input
            type="text"
            name="genre"
            value={movieDraft.genre}
            onChange={handleMovieFieldChange}
          />
        </label>

        <label className="field">
          Статус
          <select
            name="status"
            value={movieDraft.status}
            onChange={handleMovieFieldChange}
          >
            <option value="хочу подивитися">Хочу подивитися</option>
            <option value="переглянуто">Переглянуто</option>
          </select>
        </label>

        <label className="field field-wide">
          Відгук
          <textarea
            name="review"
            value={movieDraft.review}
            onChange={handleMovieFieldChange}
            rows="5"
          />
        </label>

        {formError && (
          <p className="form-message form-error" role="alert">
            {formError}
          </p>
        )}
        {success && (
          <p className="form-message form-success" role="status">
            {success}
          </p>
        )}

        <button className="submit-button" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Зберігаємо…' : 'Додати запис'}
        </button>
      </form>

      <section className="movie-list-section" aria-labelledby="movie-list-title">
        <div className="movie-list-heading">
          <h2 id="movie-list-title">Моя колекція</h2>
          <span className="movie-count">{sortedMovies.length}</span>
        </div>

        <label className="field movie-filter">
          Фільтр за статусом
          <select
            value={statusFilter}
            onChange={(changeEvent) =>
              setStatusFilter(changeEvent.target.value)
            }
          >
            <option value="all">Усі статуси</option>
            <option value="переглянуто">Переглянуто</option>
            <option value="хочу подивитися">Хочу подивитися</option>
          </select>
        </label>

        {isLoadingMovies && (
          <p className="list-status" role="status">
            Завантаження записів…
          </p>
        )}

        {movieListError && (
          <div className="list-error" role="alert">
            <p>{movieListError}</p>
            <button
              className="retry-button"
              type="button"
              onClick={retryMovieListLoad}
            >
              Спробувати ще раз
            </button>
          </div>
        )}

        {!isLoadingMovies && !movieListError && sortedMovies.length === 0 && (
          <p className="list-status">
            {statusFilter === 'all'
              ? 'Записів поки немає. Додайте перший фільм або серіал вище.'
              : 'За вибраним статусом записів немає.'}
          </p>
        )}

        {!movieListError && sortedMovies.length > 0 && (
          <ul className="movie-list" aria-busy={isLoadingMovies}>
            {sortedMovies.map((savedMovie) => (
              <li className="movie-card" key={savedMovie.id}>
                <div className="movie-card-heading">
                  <h3>{savedMovie.title}</h3>
                  <span
                    className={`movie-status ${
                      savedMovie.status === 'переглянуто' ? 'is-watched' : ''
                    }`}
                  >
                    {savedMovie.status}
                  </span>
                </div>
                {editingMovie?.id === savedMovie.id ? (
                  <form
                    className="movie-edit-form"
                    onSubmit={handleEditSubmit}
                    noValidate
                  >
                    <label className="field">
                      Назва
                      <input
                        name="title"
                        value={editingMovie.title}
                        onChange={handleEditFieldChange}
                        aria-required="true"
                      />
                    </label>
                    <label className="field">
                      Жанр
                      <input
                        name="genre"
                        value={editingMovie.genre}
                        onChange={handleEditFieldChange}
                      />
                    </label>
                    <label className="field">
                      Статус
                      <select
                        name="status"
                        value={editingMovie.status}
                        onChange={handleEditFieldChange}
                      >
                        <option value="хочу подивитися">Хочу подивитися</option>
                        <option value="переглянуто">Переглянуто</option>
                      </select>
                    </label>
                    <label className="field">
                      Відгук
                      <textarea
                        name="review"
                        value={editingMovie.review}
                        onChange={handleEditFieldChange}
                        rows="4"
                      />
                    </label>
                    {editError && (
                      <p className="form-message form-error" role="alert">
                        {editError}
                      </p>
                    )}
                    <div className="edit-actions">
                      <button
                        className="submit-button"
                        type="submit"
                        disabled={isSavingEdit || deletingMovieId !== null}
                      >
                        {isSavingEdit ? 'Зберігаємо…' : 'Зберегти зміни'}
                      </button>
                      <button
                        className="cancel-button"
                        type="button"
                        disabled={isSavingEdit || deletingMovieId !== null}
                        onClick={() => {
                          setEditingMovie(null)
                          setEditError('')
                        }}
                      >
                        Скасувати
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <dl className="movie-details">
                      <div>
                        <dt>Жанр</dt>
                        <dd>{savedMovie.genre || 'Не вказано'}</dd>
                      </div>
                      <div>
                        <dt>Відгук</dt>
                        <dd>{savedMovie.review || 'Відгук відсутній'}</dd>
                      </div>
                    </dl>
                    <button
                      className="edit-button"
                      type="button"
                      disabled={editingMovie !== null}
                      onClick={() => startEditing(savedMovie)}
                    >
                      Редагувати
                    </button>
                  </>
                )}
                {deleteError &&
                  String(deleteError.id) === String(savedMovie.id) && (
                    <p className="delete-error" role="alert">
                      {deleteError.message}
                    </p>
                  )}
                <button
                  className="delete-button"
                  type="button"
                  disabled={deletingMovieId !== null}
                  onClick={() => handleDelete(savedMovie)}
                >
                  {String(deletingMovieId) === String(savedMovie.id)
                    ? 'Видаляємо…'
                    : 'Видалити'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}

export default App
