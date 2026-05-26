import { useEffect, useMemo, useState } from 'react'
import './App.css'

const OMDB_URL = 'https://www.omdbapi.com/'
const OMDB_API_KEY = import.meta.env.VITE_OMDB_API_KEY || ''

function App() {
  const [query, setQuery] = useState('')
  const [movies, setMovies] = useState([])
  const [ratings, setRatings] = useState({})
  const [status, setStatus] = useState('idle')
  const [message, setMessage] = useState('')

  const normalizedQuery = query.trim()
  const canSearch = normalizedQuery.length >= 3

  const handleQueryChange = (event) => {
    const nextQuery = event.target.value
    setQuery(nextQuery)

    if (nextQuery.trim().length < 3) {
      setMovies([])
      setStatus('idle')
      setMessage('')
    }
  }

  useEffect(() => {
    if (normalizedQuery.length < 3) {
      return
    }

    if (!OMDB_API_KEY) {
      const timer = window.setTimeout(() => {
        setMovies([])
        setStatus('error')
        setMessage('OMDb API key is missing.')
      }, 0)

      return () => window.clearTimeout(timer)
    }

    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setStatus('loading')
      setMessage('')

      try {
        const params = new URLSearchParams({
          apikey: OMDB_API_KEY,
          s: normalizedQuery,
          type: 'movie',
        })

        const response = await fetch(`${OMDB_URL}?${params}`, {
          signal: controller.signal,
        })
        const data = await response.json()

        if (data.Response === 'False') {
          setMovies([])
          setStatus('empty')
          setMessage(data.Error || 'No movies found.')
          return
        }

        setMovies(data.Search || [])
        setStatus('ready')
      } catch (error) {
        if (error.name === 'AbortError') return
        setMovies([])
        setStatus('error')
        setMessage('Something went wrong while searching OMDb.')
      }
    }, 350)

    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [normalizedQuery])

  const helperText = useMemo(() => {
    if (!query) return 'Type at least 3 characters to find movie posters.'
    if (normalizedQuery.length < 3) return 'Keep typing...'
    if (status === 'loading') return 'Searching OMDb...'
    if (status === 'ready') return `${movies.length} movie result${movies.length === 1 ? '' : 's'}`
    return message
  }, [message, movies.length, normalizedQuery.length, query, status])

  return (
    <main className="app-shell">
      <header className="brand-panel">
        <a className="logo" href="/" aria-label="MOZI.forum home">
          <span>MOZI</span>
          <strong>.forum</strong>
        </a>
      </header>

      <section className="search-area" aria-label="Movie search">
        <label className="search-field">
          <span>Movie title</span>
          <input
            autoComplete="off"
            autoFocus
            onChange={handleQueryChange}
            placeholder="Search for a movie..."
            type="search"
            value={query}
          />
        </label>

        <p className="search-status" aria-live="polite">
          {helperText}
        </p>
      </section>

      <section className="results" aria-label="Search results">
        {movies.map((movie) => (
          <article className="movie-card" key={movie.imdbID}>
            <div
              className="rating-stars"
              aria-label={`Rate ${movie.Title}`}
              role="radiogroup"
            >
              {Array.from({ length: 10 }, (_, index) => {
                const score = index + 1
                const selectedScore = ratings[movie.imdbID] || 0

                return (
                  <button
                    aria-checked={selectedScore === score}
                    aria-label={`${score} star${score === 1 ? '' : 's'}`}
                    className={score <= selectedScore ? 'is-active' : ''}
                    key={score}
                    onClick={() =>
                      setRatings((currentRatings) => ({
                        ...currentRatings,
                        [movie.imdbID]: score,
                      }))
                    }
                    role="radio"
                    type="button"
                  >
                    ★
                  </button>
                )
              })}
            </div>
            <div className="poster-wrap">
              {movie.Poster && movie.Poster !== 'N/A' ? (
                <img src={movie.Poster} alt={`${movie.Title} poster`} />
              ) : (
                <div className="poster-fallback">No poster</div>
              )}
            </div>
            <div className="movie-info">
              <p className="movie-year">{movie.Year}</p>
              <h2>{movie.Title}</h2>
              <a
                href={`https://www.imdb.com/title/${movie.imdbID}/`}
                target="_blank"
                rel="noreferrer"
              >
                Open on IMDb
              </a>
            </div>
          </article>
        ))}

        {!canSearch && normalizedQuery.length < 3 && (
          <div className="empty-state">
            Neon posters will appear here as soon as the search gets specific.
          </div>
        )}
      </section>
    </main>
  )
}

export default App
