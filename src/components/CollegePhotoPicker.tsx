import { Trash2, Upload } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { compressCollegePhoto } from '../lib/image-upload';
import type { GalleryItem } from '../types/campus';
import { ResilientImage } from './ResilientImage';

interface CollegePhotoPickerProps {
  label: string;
  imageUrl: string;
  previewTitle: string;
  galleryItems: GalleryItem[];
  onChange: (nextUrl: string) => void;
  allowEmpty?: boolean;
}

export function CollegePhotoPicker({
  label,
  imageUrl,
  previewTitle,
  galleryItems,
  onChange,
  allowEmpty = true,
}: CollegePhotoPickerProps) {
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setUploading(true);
    try {
      const dataUrl = await compressCollegePhoto(file);
      onChange(dataUrl);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to process photo.'
      );
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-3 bg-white border border-[#E7E2D8] rounded-xl p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#1C1917]">{label}</p>
        <span className="text-[11px] text-[#57534E]">
          Device upload or College Gallery only
        </span>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]"
        >
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
        <div className="sm:col-span-5 aspect-[4/3] rounded-lg overflow-hidden bg-[#EBE6DF] border border-[#E7E2D8]">
          <ResilientImage
            src={imageUrl}
            alt={previewTitle}
            title={previewTitle || 'College Photo'}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="sm:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>
                {uploading
                  ? 'Processing Photo...'
                  : imageUrl
                    ? 'Replace from Device'
                    : 'Upload College Photo'}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => void handleFileChange(e)}
                className="sr-only"
              />
            </label>

            {allowEmpty && imageUrl && (
              <button
                type="button"
                onClick={() => onChange('')}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#991B1B] bg-[#FEF2F2] rounded-lg hover:bg-[#FEE2E2] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            )}
          </div>

          <p className="text-xs text-[#57534E] leading-relaxed">
            Upload a photograph directly from your computer or phone. Outside
            internet photo links are disabled.
          </p>
        </div>
      </div>

      {galleryItems.length > 0 && (
        <div className="pt-3 border-t border-[#E7E2D8] space-y-2">
          <p className="text-xs font-medium text-[#57534E]">
            Or reuse an uploaded photo from your College Gallery:
          </p>
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-28 overflow-y-auto">
            {galleryItems.map((item) => {
              const selected = imageUrl === item.imageUrl;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.title}
                  onClick={() => onChange(item.imageUrl)}
                  className={`aspect-[4/3] rounded-md overflow-hidden border-2 cursor-pointer transition-all ${
                    selected
                      ? 'border-[#1E3A8A] ring-2 ring-[#1E3A8A]/30'
                      : 'border-[#E7E2D8] hover:border-[#1E3A8A]/60'
                  }`}
                >
                  <ResilientImage
                    src={item.imageUrl}
                    alt={item.title}
                    title={item.title}
                    className="w-full h-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
