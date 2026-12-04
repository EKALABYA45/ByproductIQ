'use client';

import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { apiRequest } from '@/src/services/apiClient';
import styles from './FileUploader.module.scss';

interface FileUploaderProps {
  photos: string[];
  onChange: (next: string[]) => void;
  maxFiles?: number;
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.readAsDataURL(file);
  });
}

export function FileUploader({
  photos,
  onChange,
  maxFiles = 4,
}: FileUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError('');
    const remaining = maxFiles - photos.length;
    if (remaining <= 0) {
      setError(`Maximum ${maxFiles} photos allowed.`);
      return;
    }

    const picked = Array.from(fileList)
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, remaining);

    if (picked.length === 0) {
      setError('Please select image files (JPG, PNG, or WebP).');
      return;
    }

    setUploading(true);
    try {
      const encoded = await Promise.all(picked.map(readAsDataUrl));
      const uploadedUrls: string[] = [];

      for (const dataUrl of encoded) {
        const { ok, data } = await apiRequest('/api/upload', {
          method: 'POST',
          body: JSON.stringify({ image: dataUrl }),
        });
        if (!ok || !data?.url) {
          throw new Error(data?.error || 'Photo upload failed.');
        }
        uploadedUrls.push(String(data.url));
      }

      onChange([...photos, ...uploadedUrls]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not upload one of the selected photos.'
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={styles.wrap}>
      <div
        className={`${styles.dropzone} ${dragging ? styles.dragging : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        aria-label="Upload material photos"
      >
        {uploading ? (
          <Loader2 size={26} style={{ animation: 'spin 1s linear infinite' }} />
        ) : (
          <ImagePlus size={26} />
        )}
        <div>
          <strong>
            {uploading ? 'Uploading photos...' : `Drag & drop up to ${maxFiles} photos`}
          </strong>
          <p className={styles.sub}>
            {uploading
              ? 'Saving to Cloudinary...'
              : `or click to browse (${photos.length}/${maxFiles} added)`}
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            void handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </div>

      {error && <p className={styles.error}>{error}</p>}

      {photos.length > 0 && (
        <div className={styles.previewGrid}>
          {photos.map((src, idx) => (
            <div key={`${idx}-${src.slice(0, 24)}`} className={styles.previewItem}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`Material preview ${idx + 1}`} className={styles.img} />
              <button
                type="button"
                className={styles.removeBtn}
                onClick={() => onChange(photos.filter((_, i) => i !== idx))}
                aria-label={`Remove photo ${idx + 1}`}
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
