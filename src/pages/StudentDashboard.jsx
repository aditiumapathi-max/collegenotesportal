import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Download,
  Eye,
  FileText,
  FilterX,
  Search,
  Sparkles,
  User,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import PdfPreviewModal from '../components/PdfPreviewModal';
import {
  SEMESTERS,
  downloadNoteFile,
  fetchNotes,
  formatDate,
  formatFileSize,
} from '../lib/notesService';

export default function StudentDashboard() {
  const [activeTab, setActiveTab] = useState('all');
  const [notes, setNotes] = useState([]);
  const [loadingNotes, setLoadingNotes] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [semesterFilter, setSemesterFilter] = useState('all');
  const [error, setError] = useState('');
  const [downloadingId, setDownloadingId] = useState(null);
  const [previewNote, setPreviewNote] = useState(null);

  useEffect(() => {
    async function load() {
      setLoadingNotes(true);
      setError('');
      try {
        const data = await fetchNotes();
        setNotes(data);
      } catch (err) {
        setError(err.message || 'Failed to load available notes.');
      } finally {
        setLoadingNotes(false);
      }
    }
    load();
  }, []);

  const subjects = useMemo(() => {
    const map = new Map();
    notes.forEach((n) => {
      if (n.subject) {
        const key = n.subject.trim().toLowerCase();
        if (!map.has(key)) map.set(key, n.subject.trim());
      }
    });
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = notes.filter((n) => {
      const matchesSubject =
        subjectFilter === 'all' ||
        n.subject.trim().toLowerCase() === subjectFilter.toLowerCase();
      const matchesSemester =
        semesterFilter === 'all' || n.semester === semesterFilter;
      const matchesSearch =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.subject.toLowerCase().includes(q) ||
        (n.description || '').toLowerCase().includes(q) ||
        (n.file_name || '').toLowerCase().includes(q);

      return matchesSubject && matchesSemester && matchesSearch;
    });

    if (activeTab === 'pdfs') {
      return list.filter((n) => (n.file_type || '').toUpperCase() === 'PDF');
    }
    return list;
  }, [notes, searchQuery, subjectFilter, semesterFilter, activeTab]);

  async function handleDownload(note) {
    setDownloadingId(note.id);
    setError('');
    try {
      await downloadNoteFile(note);
    } catch (err) {
      setError(err.message || 'Could not download this document.');
    } finally {
      setDownloadingId(null);
    }
  }

  function resetFilters() {
    setSearchQuery('');
    setSubjectFilter('all');
    setSemesterFilter('all');
  }

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    subjectFilter !== 'all' ||
    semesterFilter !== 'all';

  const navItems = [
    { key: 'all', label: 'All Available Notes', icon: BookOpen },
    { key: 'pdfs', label: 'PDF Previewable', icon: Sparkles },
  ];

  return (
    <DashboardLayout
      title="Student Dashboard"
      subtitle="Search, filter, preview, and download published lecture notes"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {error && <div className="alert alert-error">{error}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Available Notes</span>
          <strong className="stat-value">{notes.length}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Subjects</span>
          <strong className="stat-value">{subjects.length}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Showing Results</span>
          <strong className="stat-value">{filteredNotes.length}</strong>
        </div>
      </div>

      <section className="panel-card">
        <div className="filter-bar">
          <div className="search-box search-box-lg">
            <Search size={18} />
            <input
              type="search"
              placeholder="Search by title, subject, keyword, or filename..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="filter-selects">
            <select
              aria-label="Filter by Subject"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
            >
              <option value="all">All Subjects</option>
              {subjects.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by Semester"
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value)}
            >
              <option value="all">All Semesters</option>
              {SEMESTERS.map((sem) => (
                <option key={sem} value={sem}>
                  {sem}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={resetFilters}
              >
                <FilterX size={16} />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {loadingNotes ? (
          <div className="empty-state">
            <div className="spinner" />
            <p className="muted-text">Loading available notes...</p>
          </div>
        ) : filteredNotes.length === 0 ? (
          <div className="empty-state">
            <FileText size={40} className="text-primary" />
            <h3>No notes found</h3>
            <p className="muted-text">
              {hasActiveFilters
                ? 'Try clearing your search or changing the subject/semester filter.'
                : 'No lecture notes have been published yet.'}
            </p>
          </div>
        ) : (
          <div className="notes-grid">
            {filteredNotes.map((note) => {
              const fileType = (note.file_type || '').toUpperCase();
              const canPreview = fileType === 'PDF' || fileType === 'TXT';

              return (
                <article key={note.id} className="note-card">
                  <div className="note-card-top">
                    <span className="badge badge-blue">{fileType}</span>
                    <span className="badge badge-soft">{note.semester}</span>
                  </div>

                  <h3 className="note-title">{note.title}</h3>
                  <p className="note-subject">{note.subject}</p>

                  {note.description && (
                    <p className="note-description">{note.description}</p>
                  )}

                  <div className="note-meta">
                    <span>
                      <User size={14} />
                      {note.uploader_name || 'Faculty'}
                    </span>
                    <span>
                      <Calendar size={14} />
                      {formatDate(note.created_at)}
                    </span>
                    <span>{formatFileSize(note.file_size)}</span>
                  </div>

                  <div className="note-actions">
                    {canPreview && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setPreviewNote(note)}
                      >
                        <Eye size={15} />
                        <span>{fileType === 'PDF' ? 'Preview PDF' : 'Preview'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleDownload(note)}
                      disabled={downloadingId === note.id}
                    >
                      <Download size={15} />
                      <span>
                        {downloadingId === note.id ? 'Downloading...' : 'Download'}
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {previewNote && (
        <PdfPreviewModal note={previewNote} onClose={() => setPreviewNote(null)} />
      )}
    </DashboardLayout>
  );
}
