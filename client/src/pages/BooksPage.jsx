import { useEffect, useState } from 'react';
import { useAuth } from '../useAuth.js';
import { createAuthor, deleteAuthor, listAuthors, updateAuthor } from '../api/authors.js';
import AuthorPanel from '../components/AuthorPanel.jsx';
import { createBook, deleteBook, getStats, listBooks, replaceBook, updateBook } from '../api/books.js';
import BookFilters from '../components/BookFilters.jsx';
import BookForm from '../components/BookForm.jsx';
import BookList from '../components/BookList.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import ReadingStats from '../components/ReadingStats.jsx';

const PAGE_SIZE = 10;
const initialFilters = { q: '', genre: '', author: '', read: '', sort: '', order: 'asc', page: 1 };

export default function BooksPage() {
  const { user, logout, notice } = useAuth();
  const [filters, setFilters] = useState(initialFilters);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const [statsResult, setStatsResult] = useState(null);
  const [authorRevision, setAuthorRevision] = useState(0);
  const [authorsResult, setAuthorsResult] = useState(null);
  const [editing, setEditing] = useState(null);
  const [formVersion, setFormVersion] = useState(0);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState(null);
  const loading = result?.filters !== filters || result?.revision !== revision;
  const books = result?.filters === filters ? result.books : [];
  const total = result?.filters === filters ? result.total : 0;
  const listError = loading ? '' : result.error;
  const authors = authorsResult?.authors ?? [];
  const authorsLoading = authorsResult?.revision !== authorRevision;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function load() {
      try {
        const { books, total } = await listBooks({ ...filters, limit: PAGE_SIZE }, signal);
        if (signal.aborted) return;
        const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));
        if (filters.page > lastPage) {
          setFilters((current) => current === filters ? { ...current, page: lastPage } : current);
          return;
        }
        setResult({ filters, revision, books, total, error: '' });
      } catch (error) {
        if (!signal.aborted && error.name !== 'AbortError') {
          setResult({ filters, revision, books: [], total: 0, error: error.message });
        }
      }
    }

    load();
    return () => controller.abort();
  }, [filters, revision]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function load() {
      try {
        const stats = await getStats(signal);
        if (!signal.aborted) setStatsResult({ revision, stats, error: '' });
      } catch (error) {
        if (!signal.aborted && error.name !== 'AbortError') {
          setStatsResult({ revision, stats: null, error: error.message });
        }
      }
    }

    load();
    return () => controller.abort();
  }, [revision]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function load() {
      try {
        const authors = await listAuthors(signal);
        if (!signal.aborted) setAuthorsResult({ revision: authorRevision, authors, error: null });
      } catch (error) {
        if (!signal.aborted && error.name !== 'AbortError') {
          setAuthorsResult({ revision: authorRevision, authors: [], error });
        }
      }
    }

    load();
    return () => controller.abort();
  }, [authorRevision]);

  function refreshAuthors() {
    setAuthorRevision((current) => current + 1);
  }

  function refresh() {
    setRevision((current) => current + 1);
  }

  async function saveChange(action) {
    setSaving(true);
    try {
      await action();
      refresh();
    } finally {
      setSaving(false);
    }
  }

  async function addAuthor(fields) {
    await saveChange(() => createAuthor(fields));
    refreshAuthors();
  }

  async function editAuthor(id, fields) {
    await saveChange(() => updateAuthor(id, fields));
    refreshAuthors();
  }

  async function removeAuthor(id) {
    await saveChange(() => deleteAuthor(id));
    setFilters((current) => (
      current.author === id ? { ...current, author: '', page: 1 } : current
    ));
    refreshAuthors();
  }

  async function saveForm(fields) {
    await saveChange(() => editing ? replaceBook(editing.id, fields) : createBook(fields));
    setEditing(null);
    setFormVersion((version) => version + 1);
  }

  async function changeBook(action) {
    setActionError(null);
    try {
      await saveChange(action);
    } catch (error) {
      setActionError(error);
    }
  }

  function toggleRead(book) {
    const fields = book.read ? { read: false, rating: null } : { read: true };
    return changeBook(() => updateBook(book.id, fields));
  }

  async function removeBook(book) {
    if (!window.confirm(`Delete “${book.title}” from your reading list?`)) return;
    await changeBook(async () => {
      await deleteBook(book.id);
      if (editing?.id === book.id) setEditing(null);
    });
  }

  return (
    <>
      <header className="masthead">
        <div className="container masthead-inner">
          <div>
            <h1>Reading List</h1>
            <div className="signed-in">
              <span>{user.email} ({user.role})</span>
              <button className="button" type="button" onClick={logout}>Log out</button>
            </div>
          </div>
          <a className="mobile-add" href="#book-form" onClick={() => { if (!saving) setEditing(null); }}>Add a book</a>
        </div>
      </header>
      <main className="container main-content">
        {notice && <p className="notice error" role="alert">{notice}</p>}
        <ReadingStats
          stats={statsResult?.stats}
          error={statsResult?.revision === revision ? statsResult.error : ''}
          loading={statsResult?.revision !== revision}
        />
        <div className="workspace">
          <section className="library" aria-labelledby="library-heading">
            <h2 id="library-heading">Your books</h2>
            <BookFilters
              filters={filters}
              authors={authors}
              onChange={(name, value) => setFilters((current) => ({ ...current, [name]: value, page: 1 }))}
            />
            <ErrorMessage className="notice error" error={actionError} />
            <BookList
              books={books}
              loading={loading}
              error={listError}
              page={filters.page}
              pageCount={Math.max(1, Math.ceil(total / PAGE_SIZE))}
              onPageChange={(page) => setFilters((current) => ({ ...current, page }))}
              onRetry={refresh}
              onEdit={setEditing}
              onToggle={toggleRead}
              onRate={(book, rating) => changeBook(() => updateBook(book.id, { rating }))}
              onDelete={removeBook}
              saving={saving || loading}
            />
          </section>
          <div className="side-panel">
            <BookForm
              key={`${editing?.id ?? 'new'}-${formVersion}`}
              book={editing}
              authors={authors}
              saving={saving}
              onSave={saveForm}
              onCancel={() => setEditing(null)}
            />
            <AuthorPanel
              authors={authors}
              error={authorsLoading ? null : authorsResult?.error}
              loading={authorsLoading}
              saving={saving}
              admin={user.role === 'admin'}
              onAdd={addAuthor}
              onEdit={editAuthor}
              onDelete={removeAuthor}
              onRetry={refreshAuthors}
            />
          </div>
        </div>
      </main>
    </>
  );
}
