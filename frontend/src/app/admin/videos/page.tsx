'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { ArrowLeft, Film, Loader2, Trash2, Upload } from 'lucide-react';
import { getTranslator } from '@/lib/translations';
import GoogleTranslate from '@/components/GoogleTranslate';
import api from '@/lib/api';
import { getMediaUrl } from '@/lib/media';

interface HeroVideo {
  id: number;
  url: string;
  originalName?: string | null;
}

const MAX_BYTES = 40 * 1024 * 1024;

export default function AdminVideosPage() {
  const t = getTranslator('AdminVideosPage');
  const router = useRouter();
  const [videos, setVideos] = useState<HeroVideo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(() => {
    return api.get('/hero-videos')
      .then((res) => setVideos(res.data || []))
      .catch(() => toast.error(t('errors.loadFailed')))
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    if (!localStorage.getItem('access_token')) {
      router.push('/login');
      return;
    }
    load();
  }, [router, load]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setIsUploading(true);
    for (const file of files) {
      const lower = file.name.toLowerCase();
      if (!lower.endsWith('.mp4') && !lower.endsWith('.webm')) {
        toast.error(`${file.name} ${t('errors.wrongType')}`);
        continue;
      }
      if (file.size > MAX_BYTES) {
        toast.error(`${file.name} ${t('errors.tooBig')}`);
        continue;
      }
      const formData = new FormData();
      formData.append('file', file);
      try {
        await api.post('/hero-videos', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
        toast.success(`${file.name}: ${t('uploadSuccess')}`);
      } catch (err: any) {
        const apiMessage = err?.response?.data?.message;
        toast.error(`${file.name}: ${Array.isArray(apiMessage) ? apiMessage.join(', ') : apiMessage || t('errors.uploadFailed')}`);
      }
    }
    await load();
    setIsUploading(false);
  };

  const handleDelete = async (video: HeroVideo) => {
    if (!window.confirm(t('confirmDelete'))) return;
    try {
      await api.delete(`/hero-videos/${video.id}`);
      toast.success(t('deleteSuccess'));
      setVideos((current) => current.filter((v) => v.id !== video.id));
    } catch {
      toast.error(t('errors.deleteFailed'));
    }
  };

  if (isLoading) {
    return <div className="min-h-screen bg-white text-slate-900 flex items-center justify-center">{t('loading')}</div>;
  }

  return (
    <main className="min-h-screen bg-white text-slate-900 p-6 lg:p-10 font-sans">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex items-center justify-between bg-slate-50 border border-slate-200 p-6 rounded-2xl shadow-xl flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600/10 border border-blue-200/30 rounded-xl text-blue-700">
              <Film className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t('title')}</h1>
              <p className="text-sm text-slate-600 max-w-xl">{t('subtitle')}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <GoogleTranslate />
            <Link
              href="/admin"
              className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-xl text-sm font-medium text-slate-800 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t('backToDashboard')}</span>
            </Link>
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8 shadow-xl space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-900">{t('count', { count: videos.length })}</p>
              <p className="text-xs text-slate-500">{t('hint')}</p>
            </div>
            <div>
              <input
                ref={inputRef}
                type="file"
                accept="video/mp4,video/webm"
                multiple
                onChange={handleUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={isUploading}
                onClick={() => inputRef.current?.click()}
                className="flex items-center gap-2 px-5 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-sm font-bold transition-colors cursor-pointer shadow-lg"
              >
                {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                <span>{isUploading ? t('uploading') : t('upload')}</span>
              </button>
            </div>
          </div>

          {videos.length === 0 ? (
            <p className="text-sm text-slate-600 py-8 text-center">{t('empty')}</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {videos.map((video) => (
                <div key={video.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <video
                    src={getMediaUrl(video.url)}
                    muted
                    controls
                    preload="metadata"
                    playsInline
                    className="w-full aspect-video bg-black object-cover"
                  />
                  <div className="flex items-center justify-between gap-2 p-3">
                    <span className="text-xs text-slate-600 truncate" title={video.originalName || ''}>
                      {video.originalName || video.url}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(video)}
                      className="flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('delete')}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
