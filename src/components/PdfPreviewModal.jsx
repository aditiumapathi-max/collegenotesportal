import { useEffect, useState } from 'react';
import { Download, FileText, X } from 'lucide-react';
import { downloadNoteFile, getSignedUrl } from '../lib/notesService';

export default function PdfPreviewModal({ note, onClose }) {
  const [signedUrl, setSignedUrl] = useState('');
  const [textContent, setTextContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);

  const fileType = note?.file_type?.toLowerCase();
  const isPdf = fileType === 'pdf';
  const isTxt = fileType === 'txt';

  useEffect(() => {
    if (!note) return;
    let cancelled = false;

    async function loadPreview() {
      setLoading(true);
      setError('');
      setTextContent('');
      try {
        const url = await getSignedUrl(note.file_path, 300);
        if (cancelled) return;
        setSignedUrl(url);

        if (isTxt) {
          const res = await fetch(url);
          if (!res.ok) throw new Error('Could not load text file preview.');
          const txt = await res.text();
          if (!cancelled) setTextContent(txt);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Failed to generate preview.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadPreview();
    return () => {
      cancelled = true;
    };
  }, [note, isTxt]);

  if (!note) return null;

  async function handleDownload() {
    setDownloading(true);
    try {
      await downloadNoteFile(note);
    } catch (err) {
      setError(err.message || 'Download failed.');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-panel preview-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-group">
            <FileText size={20} className="text-primary" />
            <div>
              <h2 className="modal-title">{note.title}</h2>
              <p className="modal-subtitle">
                {note.subject} &middot; {note.semester} &middot; {note.file_name}
              </p>
            </div>
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleDownload}
              disabled={downloading}
            >
              <Download size={16} />
              <span>{downloading ? 'Downloading...' : 'Download'}</span>
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={onClose}
              aria-label="Close preview"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="modal-body preview-body">
          {loading && (
            <div className="full-center">
              <div className="spinner" />
              <p className="muted-text">Loading document preview...</p>
            </div>
          )}

          {!loading && error && (
            <div className="alert alert-error">{error}</div>
          )}

          {!loading && !error && isPdf && signedUrl && (
            <iframe
              src={signedUrl}
              title={note.title}
              className="pdf-iframe"
            />
          )}

          {!loading && !error && isTxt && (
            <pre className="txt-preview">{textContent}</pre>
          )}

          {!loading && !error && !isPdf && !isTxt && (
            <div className="preview-fallback">
              <FileText size={42} className="text-primary" />
              <h3>Preview not available for {note.file_type} files</h3>
              <p className="muted-text">
                Browsers can preview PDF and TXT files inline. Download this{' '}
                {note.file_type} document to view it in Microsoft Word or LibreOffice.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleDownload}
                disabled={downloading}
              >
                <Download size={16} />
                <span>Download {note.file_name}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
