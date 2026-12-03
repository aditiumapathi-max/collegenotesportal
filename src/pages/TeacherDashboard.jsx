import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Download,
  Eye,
  FileText,
  FolderOpen,
  PlusCircle,
  Search,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import PdfPreviewModal from '../components/PdfPreviewModal';
import { useAuth } from '../context/AuthContext';
import {
  ALLOWED_EXTENSIONS,
  SEMESTERS,
  deleteNote,
  downloadNoteFile,
  fetchNotes,
  formatDate,
  formatFileSize,
  getFileExtension,
  uploadNote,
} from '../lib/notesService';

export default function TeacherDashboard() {
  const { user, profile } = useAuth();
  const [activeTab, setActiveTab] = useState('notes');
  const [notes, setNotes] = useState([]);
  const [loadingNotes, setLoadingNotes] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  // Upload form state
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [semester, setSemester] = useState(SEMESTERS[0]);
  const [description, setDescription] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  // Action states
  const [deletingId, setDeletingId] = useState(null);
  const [previewNote, setPreviewNote] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetchNotes()
      .then((data) => {
        if (!cancelled) setNotes(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load notes.');
      })
      .finally(() => {
        if (!cancelled) setLoadingNotes(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.subject.toLowerCase().includes(q) ||
        n.semester.toLowerCase().includes(q) ||
        (n.description || '').toLowerCase().includes(q)
    );
  }, [notes, searchQuery]);

  const uniqueSubjects = useMemo(
    () => new Set(notes.map((n) => n.subject.trim().toLowerCase())).size,
    [notes]
  );

  function handleFileChange(e) {
    const selected = e.target.files?.[0];
    setError('');
    if (!selected) {
      setFile(null);
      return;
    }
    const ext = getFileExtension(selected.name);
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setError('Invalid file format. Please select a PDF, DOC, DOCX, or TXT file.');
      e.target.value = '';
      setFile(null);
      return;
    }
    setFile(selected);
  }

  async function handleUpload(e) {
    e.preventDefault();
    setError('');
    setStatusMessage('');

    if (!file) {
      setError('Please choose a PDF, DOC, DOCX, or TXT file to upload.');
      return;
    }

    setUploading(true);
    try {
      const created = await uploadNote({
        file,
        title,
        subject,
        semester,
        description,
        userId: user.id,
        uploaderName: profile?.full_name || profile?.username || 'Teacher',
      });

      setNotes((prev) => [created, ...prev]);
      setTitle('');
      setSubject('');
      setSemester(SEMESTERS[0]);
      setDescription('');
      setFile(null);
      setStatusMessage(`"${created.title}" uploaded and published successfully.`);
      setActiveTab('notes');
    } catch (err) {
      setError(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(note) {
    const confirmed = window.confirm(
      `Delete "${note.title}"? This will permanently remove the document from storage.`
    );
    if (!confirmed) return;

    setDeletingId(note.id);
    setError('');
    setStatusMessage('');
    try {
      await deleteNote(note);
      setNotes((prev) => prev.filter((n) => n.id !== note.id));
      setStatusMessage(`Deleted "${note.title}".`);
    } catch (err) {
      setError(err.message || 'Failed to delete note.');
    } finally {
      setDeletingId(null);
    }
  }

  const navItems = [
    { key: 'notes', label: 'Uploaded Notes', icon: FolderOpen },
    { key: 'upload', label: 'Upload New Note', icon: PlusCircle },
  ];

  return (
    <DashboardLayout
      title={activeTab === 'upload' ? 'Upload New Note' : 'Teacher Dashboard'}
      subtitle="Manage lecture notes, handouts, and study materials"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(tab) => {
        setActiveTab(tab);
        setError('');
      }}
    >
      {error && <div className="alert alert-error">{error}</div>}
      {statusMessage && <div className="alert alert-success">{statusMessage}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Uploaded Notes</span>
          <strong className="stat-value">{notes.length}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Subjects Covered</span>
          <strong className="stat-value">{uniqueSubjects}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Latest Upload</span>
          <strong className="stat-value stat-value-sm">
            {notes[0] ? formatDate(notes[0].created_at) : 'No uploads yet'}
          </strong>
        </div>
      </div>

      {activeTab === 'upload' ? (
        <section className="panel-card">
          <div className="panel-header">
            <div>
              <h2>Upload Course Material</h2>
              <p className="muted-text">
                Supported formats: PDF, DOC, DOCX, TXT (max 25 MB)
              </p>
            </div>
          </div>

          <form onSubmit={handleUpload} className="upload-form">
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="noteTitle">Document Title *</label>
                <input
                  id="noteTitle"
                  type="text"
                  required
                  placeholder="e.g. Unit 3 - Relational Database Normalization"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="noteSubject">Subject *</label>
                <input
                  id="noteSubject"
                  type="text"
                  required
                  placeholder="e.g. Database Management Systems"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="noteSemester">Semester *</label>
                <select
                  id="noteSemester"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                >
                  {SEMESTERS.map((sem) => (
                    <option key={sem} value={sem}>
                      {sem}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="noteDescription">Description</label>
              <textarea
                id="noteDescription"
                rows={3}
                placeholder="Brief summary of topics covered in these notes..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="noteFile">Select Document *</label>
              <label htmlFor="noteFile" className="file-dropzone">
                <UploadCloud size={28} className="text-primary" />
                {file ? (
                  <div className="selected-file">
                    <strong>{file.name}</strong>
                    <span className="muted-text">
                      {getFileExtension(file.name).toUpperCase()} &middot;{' '}
                      {formatFileSize(file.size)}
                    </span>
                  </div>
                ) : (
                  <div>
                    <strong>Click to choose a file</strong>
                    <p className="muted-text">PDF, DOC, DOCX, or TXT up to 25 MB</p>
                  </div>
                )}
                <input
                  id="noteFile"
                  type="file"
                  accept=".pdf,.doc,.docx,.txt"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setActiveTab('notes')}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={uploading}
              >
                <UploadCloud size={18} />
                <span>{uploading ? 'Uploading...' : 'Upload & Publish Note'}</span>
              </button>
            </div>
          </form>
        </section>
      ) : (
        <section className="panel-card">
          <div className="panel-header panel-header-wrap">
            <div>
              <h2>Uploaded Notes</h2>
              <p className="muted-text">
                All course materials published to students
              </p>
            </div>

            <div className="panel-toolbar">
              <div className="search-box">
                <Search size={16} />
                <input
                  type="search"
                  placeholder="Search uploaded notes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setActiveTab('upload')}
              >
                <PlusCircle size={18} />
                <span>Upload Note</span>
              </button>
            </div>
          </div>

          {loadingNotes ? (
            <div className="empty-state">
              <div className="spinner" />
              <p className="muted-text">Loading uploaded notes...</p>
            </div>
          ) : filteredNotes.length === 0 ? (
            <div className="empty-state">
              <FileText size={40} className="text-primary" />
              <h3>{searchQuery ? 'No matching notes' : 'No notes uploaded yet'}</h3>
              <p className="muted-text">
                {searchQuery
                  ? 'Try adjusting your search query.'
                  : 'Click "Upload Note" to publish your first lecture document.'}
              </p>
            </div>
          ) : (
            <div className="notes-grid">
              {filteredNotes.map((note) => {
                const canPreview = ['PDF', 'TXT'].includes(
                  (note.file_type || '').toUpperCase()
                );

                return (
                  <article key={note.id} className="note-card">
                    <div className="note-card-top">
                      <span className="badge badge-blue">{note.file_type}</span>
                      <span className="badge badge-soft">{note.semester}</span>
                    </div>

                    <h3 className="note-title">{note.title}</h3>
                    <p className="note-subject">{note.subject}</p>

                    {note.description && (
                      <p className="note-description">{note.description}</p>
                    )}

                    <div className="note-meta">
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
                          <span>Preview</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => downloadNoteFile(note)}
                      >
                        <Download size={15} />
                        <span>Download</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(note)}
                        disabled={deletingId === note.id}
                      >
                        <Trash2 size={15} />
                        <span>
                          {deletingId === note.id ? 'Deleting...' : 'Delete'}
                        </span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {previewNote && (
        <PdfPreviewModal note={previewNote} onClose={() => setPreviewNote(null)} />
      )}
    </DashboardLayout>
  );
}
