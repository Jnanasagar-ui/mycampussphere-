import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import type { GalleryItem } from '../types/campus';
import { GalleryPhotoModal } from './GalleryPhotoModal';
import { ResilientImage } from './ResilientImage';

interface GalleryViewProps {
  items: GalleryItem[];
  onGalleryChanged: () => void;
}

export function GalleryView({ items, onGalleryChanged }: GalleryViewProps) {
  const { userRole, getToken } = useAuth();
  const canManageGallery = userRole === 'admin' || userRole === 'faculty';

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<GalleryItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(items.map((i) => i.category)));
    return ['All', ...unique];
  }, [items]);

  const filtered = useMemo(() => {
    if (selectedCategory === 'All') return items;
    return items.filter((i) => i.category === selectedCategory);
  }, [items, selectedCategory]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxItem(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const handleDelete = async (id: number) => {
    const token = await getToken();
    if (!token) return;
    const res = await fetch(`/api/gallery/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setConfirmDeleteId(null);
      onGalleryChanged();
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E7E2D8] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-[#57534E] mb-1">
            Visual Chronicle
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1C1917] text-balance">
            Campus Gallery
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] mt-2 max-w-[60ch]">
            Documentary photography from engineering symposiums, twilight
            amphitheater concerts, design workshops, and quadrangle life.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <p className="text-xs font-mono text-[#57534E] tabular-nums whitespace-nowrap">
            {filtered.length} archival photographs
          </p>
          {canManageGallery && (
            <button
              type="button"
              onClick={() => {
                setEditingItem(null);
                setEditorOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Photo</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 p-1 bg-[#F2EFE9] rounded-lg w-fit overflow-x-auto max-w-full">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedCategory === cat
                ? 'bg-white text-[#1C1917] shadow-sm'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 bg-white border border-[#E7E2D8] rounded-xl text-center space-y-3">
          <p className="font-editorial text-xl font-semibold text-[#1C1917]">
            No college photographs uploaded yet
          </p>
          <p className="text-sm text-[#57534E] max-w-md mx-auto">
            {canManageGallery
              ? 'Upload your college campus, event, club, or achievement photos directly from your device.'
              : 'Admins and Faculty Coordinators can upload official college photographs here.'}
          </p>
          {canManageGallery && (
            <button
              type="button"
              onClick={() => {
                setEditingItem(null);
                setEditorOpen(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Upload First College Photo</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item, idx) => (
          <figure
            key={item.id}
            className={`bg-white border border-[#E7E2D8] rounded-xl overflow-hidden flex flex-col ${
              idx === 0 && selectedCategory === 'All' ? 'md:col-span-2' : ''
            }`}
          >
            <button
              type="button"
              onClick={() => setLightboxItem(item)}
              className={`block w-full bg-[#EBE6DF] overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] ${
                idx === 0 && selectedCategory === 'All'
                  ? 'aspect-[16/9]'
                  : 'aspect-[4/3]'
              }`}
            >
              <ResilientImage
                src={item.imageUrl}
                alt={item.title}
                title={item.title}
                className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
              />
            </button>
            <figcaption className="p-5 flex-1 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs text-[#57534E]">
                  <span className="font-medium text-[#1E3A8A]">
                    {item.category} · {item.location}
                  </span>
                  <span className="font-mono tabular-nums">
                    {item.capturedDate}
                  </span>
                </div>
                <h2 className="font-editorial text-lg font-semibold text-[#1C1917]">
                  {item.title}
                </h2>
                <p className="text-sm text-[#57534E] leading-relaxed">
                  {item.caption}
                </p>
                <p className="text-xs text-[#78716C] italic pt-1">
                  Photo by {item.photographer}
                </p>
              </div>

              {canManageGallery && (
                <div className="pt-3 border-t border-[#E7E2D8] flex items-center justify-end gap-2">
                  {confirmDeleteId === item.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleDelete(item.id)}
                        className="px-2.5 py-1 text-xs font-semibold text-white bg-[#991B1B] rounded-md cursor-pointer"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-1 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-md cursor-pointer"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingItem(item);
                          setEditorOpen(true);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-md hover:bg-[#EBE6DF] cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#991B1B] bg-[#FEF2F2] rounded-md hover:bg-[#FEE2E2] cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Remove</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </figcaption>
          </figure>
          ))}
        </div>
      )}

      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-title"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="max-w-4xl w-full bg-[#1C1917] text-[#FBF9F5] rounded-xl overflow-hidden border border-white/15"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-black max-h-[65vh] overflow-hidden flex items-center justify-center">
              <ResilientImage
                src={lightboxItem.imageUrl}
                alt={lightboxItem.title}
                title={lightboxItem.title}
                className="w-full max-h-[65vh] object-contain"
              />
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                aria-label="Close gallery lightbox"
                className="absolute top-3 right-3 w-10 h-10 rounded-lg bg-white text-[#1C1917] flex items-center justify-center hover:bg-[#F2EFE9] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#D6CEBE]">
                <span>{lightboxItem.category}</span>
                <span aria-hidden="true">·</span>
                <span>{lightboxItem.location}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {lightboxItem.capturedDate}
                </span>
              </div>
              <h2
                id="lightbox-title"
                className="font-editorial text-2xl font-semibold text-white"
              >
                {lightboxItem.title}
              </h2>
              <p className="text-sm text-[#D6CEBE] leading-relaxed">
                {lightboxItem.caption}
              </p>
              <p className="text-xs text-[#A8A29E] italic">
                Photographer: {lightboxItem.photographer}
              </p>
            </div>
          </div>
        </div>
      )}

      {editorOpen && (
        <GalleryPhotoModal
          existingItem={editingItem}
          onClose={() => setEditorOpen(false)}
          onSaved={onGalleryChanged}
        />
      )}
    </div>
  );
}
