import { Upload, X } from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { compressCollegePhoto } from '../lib/image-upload';
import type { GalleryItem } from '../types/campus';
import { ResilientImage } from './ResilientImage';

interface GalleryPhotoModalProps {
  existingItem: GalleryItem | null;
  onClose: () => void;
  onSaved: () => void;
}

const GALLERY_CATEGORIES = [
  'Campus',
  'Events',
  'Clubs',
  'Achievements',
  'Symposiums',
  'Culture',
  'Workshops',
  'Sports',
];

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export function GalleryPhotoModal({
  existingItem,
  onClose,
  onSaved,
}: GalleryPhotoModalProps) {
  const { user, getToken } = useAuth();
  const [title, setTitle] = useState(existingItem?.title || '');
  const [category, setCategory] = useState(
    existingItem?.category || GALLERY_CATEGORIES[0]
  );
  const [capturedDate, setCapturedDate] = useState(
    existingItem?.capturedDate || todayIsoDate()
  );
  const [photographer, setPhotographer] = useState(
    existingItem?.photographer || user?.displayName || ''
  );
  const [location, setLocation] = useState(existingItem?.location || '');
  const [caption, setCaption] = useState(existingItem?.caption || '');
  const [imageUrl, setImageUrl] = useState(existingItem?.imageUrl || '');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setUploading(true);
    try {
      const compressedDataUrl = await compressCollegePhoto(file);
      setImageUrl(compressedDataUrl);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to process image file.'
      );
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!imageUrl.trim()) {
      setErrorMsg(
        'Please upload a college photo directly from your device before saving.'
      );
      return;
    }

    const token = await getToken();
    if (!token) {
      setErrorMsg('Please sign in again to save gallery photos.');
      return;
    }

    setSaving(true);
    try {
      const url = existingItem
        ? `/api/gallery/${existingItem.id}`
        : '/api/gallery';
      const method = existingItem ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          category,
          capturedDate,
          photographer,
          location,
          caption,
          imageUrl,
          aspectHint: existingItem?.aspectHint || 'landscape',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not save photo.');
      }
      onSaved();
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to save gallery photo.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gallery-editor-title"
    >
      <div className="bg-[#FBF9F5] border border-[#E7E2D8] rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8">
        <div className="flex items-center justify-between border-b border-[#E7E2D8] pb-4 mb-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-[#57534E]">
              College Photo Archive
            </p>
            <h2
              id="gallery-editor-title"
              className="font-editorial text-2xl font-semibold text-[#1C1917]"
            >
              {existingItem
                ? 'Update College Gallery Photo'
                : 'Upload College Photo'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo editor"
            className="p-2 rounded-lg border border-[#E7E2D8] bg-white text-[#1C1917] hover:bg-[#F2EFE9] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 p-3.5 rounded-lg border bg-[#FEF2F2] border-[#FECACA] text-[#991B1B] text-sm"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center bg-white border border-[#E7E2D8] rounded-xl p-4">
            <div className="sm:col-span-5 aspect-[4/3] rounded-lg overflow-hidden bg-[#EBE6DF] border border-[#E7E2D8]">
              <ResilientImage
                src={imageUrl}
                alt={title || 'College photo preview'}
                title={title || 'Select a college photo from your device'}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="sm:col-span-7 space-y-3">
              <div>
                <label className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {uploading
                      ? 'Processing Photo...'
                      : imageUrl
                        ? 'Replace College Photo'
                        : 'Upload Photo from Device'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleFileUpload(e)}
                    className="sr-only"
                  />
                </label>
              </div>
              <p className="text-xs text-[#57534E] leading-relaxed">
                Select a photograph directly from your computer or phone. Outside
                internet URLs are disabled so only verified college photos appear
                in your gallery.
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="gal-title"
              className="block text-xs font-semibold text-[#1C1917] mb-1"
            >
              Photo Title
            </label>
            <input
              id="gal-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Annual Convocation & Main Block Campus View"
              className="w-full px-3.5 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg text-[#1C1917]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="gal-category"
                className="block text-xs font-semibold text-[#1C1917] mb-1"
              >
                Category
              </label>
              <select
                id="gal-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg text-[#1C1917]"
              >
                {GALLERY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="gal-date"
                className="block text-xs font-semibold text-[#1C1917] mb-1"
              >
                Captured Date
              </label>
              <input
                id="gal-date"
                type="date"
                required
                value={capturedDate}
                onChange={(e) => setCapturedDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#D6CEBE] rounded-lg text-[#1C1917]"
              />
            </div>

            <div>
              <label
                htmlFor="gal-location"
                className="block text-xs font-semibold text-[#1C1917] mb-1"
              >
                Campus Location
              </label>
              <input
                id="gal-location"
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Main Auditorium / Block A"
                className="w-full px-3.5 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg text-[#1C1917]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="gal-photographer"
              className="block text-xs font-semibold text-[#1C1917] mb-1"
            >
              Photographer / Department Credit
            </label>
            <input
              id="gal-photographer"
              type="text"
              required
              value={photographer}
              onChange={(e) => setPhotographer(e.target.value)}
              placeholder="e.g., College Media Club"
              className="w-full px-3.5 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg text-[#1C1917]"
            />
          </div>

          <div>
            <label
              htmlFor="gal-caption"
              className="block text-xs font-semibold text-[#1C1917] mb-1"
            >
              Caption
            </label>
            <textarea
              id="gal-caption"
              rows={3}
              required
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Describe the campus moment, event, or department..."
              className="w-full px-3.5 py-2 text-sm bg-white border border-[#D6CEBE] rounded-lg text-[#1C1917]"
            />
          </div>

          <div className="pt-4 border-t border-[#E7E2D8] flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-lg hover:bg-[#EBE6DF] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] disabled:opacity-60 cursor-pointer"
            >
              {saving
                ? 'Saving...'
                : existingItem
                  ? 'Save Photo Updates'
                  : 'Save College Photo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
