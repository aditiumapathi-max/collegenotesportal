import { supabase } from './supabaseClient';

export const BUCKET_NAME = 'college-notes';

export const ALLOWED_EXTENSIONS = ['pdf', 'doc', 'docx', 'txt'];

export const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

export const SEMESTERS = [
  'Semester 1',
  'Semester 2',
  'Semester 3',
  'Semester 4',
  'Semester 5',
  'Semester 6',
  'Semester 7',
  'Semester 8',
];

export function getFileExtension(fileName = '') {
  const parts = fileName.split('.');
  return parts.length > 1 ? parts.pop().toLowerCase() : '';
}

export function formatFileSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDate(dateString) {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function sanitizeFileName(name) {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_');
}

export async function fetchNotes() {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data, error } = await supabase
    .from('notes')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function uploadNote({
  file,
  title,
  subject,
  semester,
  description,
  userId,
  uploaderName,
}) {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (!file) throw new Error('Please select a file to upload.');

  const ext = getFileExtension(file.name);
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    throw new Error('Only PDF, DOC, DOCX, and TXT files are allowed.');
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('File size must be 25 MB or less.');
  }

  const safeName = sanitizeFileName(file.name);
  const filePath = `${userId}/${Date.now()}_${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || undefined,
    });

  if (uploadError) throw uploadError;

  const { data, error: insertError } = await supabase
    .from('notes')
    .insert({
      title: title.trim(),
      subject: subject.trim(),
      semester,
      description: description.trim(),
      file_name: file.name,
      file_path: filePath,
      file_type: ext.toUpperCase(),
      file_size: file.size,
      uploaded_by: userId,
      uploader_name: uploaderName || 'Faculty',
      is_published: true,
    })
    .select()
    .single();

  if (insertError) {
    // Clean up orphaned storage object if DB insert fails
    await supabase.storage.from(BUCKET_NAME).remove([filePath]);
    throw insertError;
  }

  return data;
}

export async function deleteNote(note) {
  if (!supabase) throw new Error('Supabase is not configured.');

  if (note.file_path) {
    const { error: storageError } = await supabase.storage
      .from(BUCKET_NAME)
      .remove([note.file_path]);

    if (storageError) throw storageError;
  }

  const { error: dbError } = await supabase
    .from('notes')
    .delete()
    .eq('id', note.id);

  if (dbError) throw dbError;
}

export async function getSignedUrl(filePath, expiresIn = 300) {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .createSignedUrl(filePath, expiresIn);

  if (error) throw error;
  return data.signedUrl;
}

export async function downloadNoteFile(note) {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .download(note.file_path);

  if (error) throw error;

  const blobUrl = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = note.file_name || 'note';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}
