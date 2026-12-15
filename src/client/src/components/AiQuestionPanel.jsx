import { useState } from 'react'

function getRequestError(error, fallback) {
  if (error instanceof TypeError) {
    return 'Не вдалося зв’язатися із сервером. Перевірте, чи запущено backend.'
  }
  if (error instanceof SyntaxError) {
    return 'Сервер повернув некоректну відповідь. Спробуйте ще раз.'
  }
  return error instanceof Error ? error.message : fallback
}

function AiQuestionPanel() {
  const [question, setQuestion] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [isAsking, setIsAsking] = useState(false)
  const [isReindexing, setIsReindexing] = useState(false)
  const isBusy = isAsking || isReindexing

  async function handleAsk(submitEvent) {
    submitEvent.preventDefault()
    setError('')
    setStatus('')

    const trimmedQuestion = question.trim()
    if (!trimmedQuestion) {
      setError('Введіть запитання про ваші фільми або серіали.')
      return
    }

    setResult(null)
    setIsAsking(true)

    try {
      const response = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmedQuestion }),
      })
      const answer = await response.json()

      if (!response.ok) {
        throw new Error(
          answer?.error || 'Не вдалося отримати відповідь від AI.',
        )
      }
      if (
        !answer ||
        typeof answer.answer !== 'string' ||
        !Array.isArray(answer.sources)
      ) {
        throw new Error('Сервер повернув некоректний результат пошуку.')
      }

      setResult(answer)
    } catch (requestError) {
      setError(
        getRequestError(
          requestError,
          'Не вдалося отримати відповідь. Спробуйте ще раз.',
        ),
      )
    } finally {
      setIsAsking(false)
    }
  }

  async function handleReindex() {
    setError('')
    setStatus('')
    setIsReindexing(true)

    try {
      const response = await fetch('/api/ai/reindex', { method: 'POST' })
      const result = await response.json()

      if (!response.ok) {
        throw new Error(result?.error || 'Не вдалося оновити індекс.')
      }
      if (!Number.isInteger(result?.indexed)) {
        throw new Error('Сервер повернув некоректний результат індексації.')
      }

      setStatus(`Індекс оновлено: ${result.indexed} записів.`)
    } catch (requestError) {
      setError(
        getRequestError(
          requestError,
          'Не вдалося оновити індекс. Перевірте сервер і базу даних.',
        ),
      )
    } finally {
      setIsReindexing(false)
    }
  }

  return (
    <section className="ai-qa-section" aria-labelledby="ai-qa-title">
      <h2 id="ai-qa-title">Запитання до моєї колекції</h2>
      <p className="ai-qa-description">
        Запитайте про фільми й серіали, які ви зберегли у WatchLog.
      </p>

      <form className="ai-qa-form" onSubmit={handleAsk} aria-busy={isAsking}>
        <label className="field" htmlFor="ai-question">
          Ваше запитання
          <input
            id="ai-question"
            type="text"
            value={question}
            onChange={(changeEvent) => setQuestion(changeEvent.target.value)}
            placeholder="Наприклад: Які комедії мені сподобалися?"
            autoComplete="off"
          />
        </label>

        <div className="ai-qa-actions">
          <button
            className="submit-button"
            type="submit"
            disabled={isBusy}
          >
            {isAsking ? 'Шукаємо відповідь…' : 'Запитати'}
          </button>
          <button
            className="cancel-button"
            type="button"
            onClick={handleReindex}
            disabled={isBusy}
          >
            {isReindexing ? 'Оновлюємо індекс…' : 'Оновити індекс'}
          </button>
        </div>
      </form>

      {error && (
        <p className="form-message form-error ai-qa-message" role="alert">
          {error}
        </p>
      )}
      {status && (
        <p className="form-message form-success ai-qa-message" role="status">
          {status}
        </p>
      )}
      {isAsking && (
        <p className="list-status ai-qa-loading" role="status">
          Шукаємо у ваших записах…
        </p>
      )}

      {result && (
        <div className="ai-qa-result">
          <section aria-labelledby="ai-answer-title">
            <h3 id="ai-answer-title">Відповідь</h3>
            <p className="ai-answer">{result.answer}</p>
          </section>

          <section className="ai-sources" aria-labelledby="ai-sources-title">
            <h3 id="ai-sources-title">Джерела</h3>
            {result.sources.length ? (
              <ol className="ai-source-list">
                {result.sources.map((source, index) => (
                  <li
                    className="ai-source"
                    key={`${source.recordId || 'source'}-${index}`}
                  >
                    <div className="ai-source-heading">
                      <strong>
                        [{source.number ?? index + 1}] {source.recordId}
                      </strong>
                      {Number.isFinite(source.similarity) && (
                        <span>
                          Схожість: {Math.round(source.similarity * 100)}%
                        </span>
                      )}
                    </div>
                    <p>{source.content}</p>
                  </li>
                ))}
              </ol>
            ) : (
              <p>Для відповіді не знайдено відповідних записів.</p>
            )}
          </section>
        </div>
      )}
    </section>
  )
}

export default AiQuestionPanel
