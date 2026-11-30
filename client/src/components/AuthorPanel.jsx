import { useState } from 'react';
import ErrorMessage from './ErrorMessage.jsx';

const currentYear = new Date().getFullYear();

export default function AuthorPanel({ authors, error, loading, saving, onAdd, onDelete, onRetry }) {
  const [name, setName] = useState('');
  const [born, setBorn] = useState('');
  const [actionError, setActionError] = useState(null);

  async function addAuthor(event) {
    event.preventDefault();
    setActionError(null);
    try {
      const fields = born === '' ? { name } : { name, born: Number(born) };
      await onAdd(fields);
      setName('');
      setBorn('');
    } catch (error) {
      setActionError(error);
    }
  }

  async function removeAuthor(author) {
    if (!window.confirm('Delete ' + author.name + '?')) return;
    setActionError(null);
    try {
      await onDelete(author.id);
    } catch (error) {
      setActionError(error);
    }
  }

  return (
    <section className="form-panel" aria-labelledby="authors-heading">
      <h2 id="authors-heading">Authors</h2>
      <form onSubmit={addAuthor}>
        <fieldset disabled={saving}>
          <label>
            Name
            <input value={name} onChange={(event) => setName(event.target.value)} required maxLength={100} />
          </label>
          <label>
            Birth year (optional)
            <input type="number" min={1000} max={currentYear} step={1} value={born} onChange={(event) => setBorn(event.target.value)} />
          </label>
          <div className="form-actions">
            <button type="submit" className="button primary">Add author</button>
          </div>
        </fieldset>
      </form>
      <ErrorMessage className="error form-error" error={actionError} />
      {loading && <p className="author-status" role="status">Loading authors…</p>}
      {error && (
        <div className="author-status">
          <ErrorMessage className="error form-error" error={error} />
          <button className="button" type="button" onClick={onRetry}>Retry</button>
        </div>
      )}
      {!loading && !error && authors.length === 0 && <p className="author-status">No authors yet.</p>}
      {authors.length > 0 && (
        <ul className="author-list" aria-label="Authors">
          {authors.map((author) => (
            <li key={author.id}>
              <span>{author.name}</span>
              <button className="button danger" type="button" disabled={saving || loading} onClick={() => removeAuthor(author)} aria-label={'Delete author ' + author.name}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
