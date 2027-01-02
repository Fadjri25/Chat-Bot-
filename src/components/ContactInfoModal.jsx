import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Database,
  Image as ImageIcon,
  Phone,
  Search,
  Video,
  X,
} from 'lucide-react';
import { triggerHaptic } from '../utils/haptics.js';

function formatStorageSize() {
  try {
    const keys = [
      'ahyeon_dm_chat_messages',
      'ahyeon_memory_vault_v1',
      'ahyeon_presence_meta_v1',
    ];
    let bytes = 0;
    for (const key of keys) {
      const value = localStorage.getItem(key);
      if (value) bytes += value.length * 2;
    }
    if (bytes < 1024) return `${bytes} B`;
    return `${(bytes / 1024).toFixed(1)} KB`;
  } catch {
    return '-';
  }
}

function getNotificationLabel() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'Tidak didukung';
  }
  if (Notification.permission === 'granted') return 'Aktif';
  if (Notification.permission === 'denied') return 'Diblokir';
  return 'Belum aktif';
}

export default function ContactInfoModal({
  isOpen,
  onClose,
  displayName,
  onUpdateDisplayName,
  statusNote,
  messages,
  onVoiceCallClick,
  onVideoCallClick,
  onSearchClick,
  onRequestNotifications,
}) {
  const [imgError, setImgError] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState(displayName);
  const [isMediaOpen, setIsMediaOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState(null);
  const [notifLabel, setNotifLabel] = useState(getNotificationLabel);

  const papMedia = useMemo(
    () =>
      (messages || []).filter(
        (msg) => msg.sender === 'bot' && Boolean(msg.imageUrl)
      ),
    [messages]
  );

  const storageSize = useMemo(() => {
    if (!isOpen) return '';
    return formatStorageSize();
  }, [isOpen, messages]);

  useEffect(() => {
    if (!isOpen) {
      setIsEditingName(false);
      setIsMediaOpen(false);
      setLightboxImage(null);
      return;
    }
    setDraftName(displayName);
    setNotifLabel(getNotificationLabel());

    const handleKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (lightboxImage) {
        setLightboxImage(null);
      } else if (isMediaOpen) {
        setIsMediaOpen(false);
      } else if (isEditingName) {
        setIsEditingName(false);
      } else {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, displayName, lightboxImage, isMediaOpen, isEditingName, onClose]);

  if (!isOpen) return null;

  const handleSaveName = () => {
    const cleaned = draftName.trim();
    if (cleaned) {
      onUpdateDisplayName(cleaned.slice(0, 28));
      triggerHaptic(10);
    }
    setIsEditingName(false);
  };

  const handleNotifPress = async () => {
    triggerHaptic(10);
    await onRequestNotifications?.();
    setNotifLabel(getNotificationLabel());
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Info kontak"
      className="animate-message fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#0b0d0e] text-[#e9edef]"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 select-none">
        <button
          type="button"
          onClick={() => {
            if (isMediaOpen) {
              setIsMediaOpen(false);
            } else {
              onClose();
            }
          }}
          title="Kembali"
          aria-label="Kembali"
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-[#1f2428] text-[#e9edef] transition active:scale-95"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <h2 className="text-[16px] font-semibold">
          {isMediaOpen ? 'Media, tautan & dok' : 'Info kontak'}
        </h2>

        {!isMediaOpen ? (
          <button
            type="button"
            onClick={() => {
              if (isEditingName) {
                handleSaveName();
              } else {
                setDraftName(displayName);
                setIsEditingName(true);
              }
            }}
            className="cursor-pointer rounded-full border border-white/10 bg-[#1f2428] px-3.5 py-1.5 text-[13px] font-medium text-[#e9edef] transition hover:bg-[#2a3036] active:scale-95"
          >
            {isEditingName ? 'Simpan' : 'Edit'}
          </button>
        ) : (
          <div className="w-[54px]" aria-hidden="true" />
        )}
      </div>

      {/* Media Gallery Sub-view */}
      {isMediaOpen ? (
        <div className="chat-scroll flex-1 overflow-y-auto px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {papMedia.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center text-[#8696a0]">
              <ImageIcon className="mb-2.5 h-10 w-10 opacity-40" />
              <p className="text-sm font-medium text-[#aebac1]">
                Belum ada foto PAP
              </p>
              <p className="mt-1 text-xs">
                Foto yang pernah dikirim Ahyeon akan muncul di sini.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1.5 pt-2 sm:grid-cols-4">
              {papMedia.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic(10);
                    setLightboxImage(item.imageUrl);
                  }}
                  className="aspect-square cursor-pointer overflow-hidden rounded-lg bg-[#1f2428] transition active:scale-95"
                  aria-label="Buka foto PAP"
                >
                  <img
                    src={item.imageUrl}
                    alt="PAP Ahyeon"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Main Contact Info View */
        <div className="chat-scroll flex-1 overflow-y-auto px-4 pb-[max(2rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto flex max-w-md flex-col items-center pt-5 pb-6">
            {/* Floating dynamic mood/status note bubble */}
            {statusNote && (
              <div className="relative mb-3 rounded-full border border-white/10 bg-[#1f2428] px-3.5 py-1.5 text-xs font-medium text-[#d1d7db] shadow-md">
                {statusNote}
                <span
                  aria-hidden="true"
                  className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-r border-b border-white/10 bg-[#1f2428]"
                />
              </div>
            )}

            {/* Large circular avatar with subtle accent ring */}
            <button
              type="button"
              onClick={() => {
                if (!imgError) {
                  triggerHaptic(10);
                  setLightboxImage('/ahyeon.jpg');
                }
              }}
              aria-label="Lihat foto profil besar"
              className="relative h-28 w-28 cursor-pointer overflow-hidden rounded-full bg-[#2a3036] ring-2 ring-[#00a884]/75 ring-offset-4 ring-offset-[#0b0d0e] transition active:scale-95"
            >
              {!imgError ? (
                <img
                  src="/ahyeon.jpg"
                  alt={displayName}
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#00a884] to-[#005c4b] text-3xl font-semibold text-[#e9edef]">
                  {(displayName || 'A').charAt(0).toUpperCase()}
                </div>
              )}
            </button>

            {/* Name (editable locally) */}
            {isEditingName ? (
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveName();
                }}
                maxLength={28}
                autoFocus
                className="mt-4 w-56 rounded-xl border border-[#00a884]/60 bg-[#1f2428] px-3 py-1.5 text-center text-lg font-semibold text-[#e9edef] outline-none"
              />
            ) : (
              <h3 className="mt-4 text-2xl font-bold tracking-tight text-[#e9edef]">
                {displayName}
              </h3>
            )}
            <p className="mt-0.5 text-[13.5px] text-[#8696a0]">
              @ahyeon.bm • +82 10-••••-2007
            </p>

            {/* 3 Circular Action Buttons */}
            <div className="mt-6 grid w-full max-w-[290px] grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(10);
                  onClose();
                  onVoiceCallClick?.();
                }}
                className="flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl bg-[#1f2428] py-3 text-[#e9edef] transition hover:bg-[#2a3036] active:scale-95"
              >
                <Phone className="h-5 w-5 text-[#00a884]" />
                <span className="text-xs font-medium text-[#d1d7db]">Suara</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic(10);
                  onClose();
                  onVideoCallClick?.();
                }}
                className="flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl bg-[#1f2428] py-3 text-[#e9edef] transition hover:bg-[#2a3036] active:scale-95"
              >
                <Video className="h-5 w-5 text-[#00a884]" />
                <span className="text-xs font-medium text-[#d1d7db]">Video</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic(10);
                  onClose();
                  onSearchClick?.();
                }}
                className="flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl bg-[#1f2428] py-3 text-[#e9edef] transition hover:bg-[#2a3036] active:scale-95"
              >
                <Search className="h-5 w-5 text-[#00a884]" />
                <span className="text-xs font-medium text-[#d1d7db]">Cari</span>
              </button>
            </div>

            {/* Menu Card */}
            <div className="mt-6 w-full divide-y divide-white/5 overflow-hidden rounded-2xl bg-[#1f2428]">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(10);
                  setIsMediaOpen(true);
                }}
                className="flex w-full cursor-pointer items-center justify-between px-4 py-3.5 text-left transition hover:bg-[#2a3036]/70 active:bg-[#2a3036]"
              >
                <div className="flex items-center gap-3">
                  <ImageIcon className="h-5 w-5 text-[#8696a0]" />
                  <span className="text-[14.5px] font-medium text-[#e9edef]">
                    Media, tautan &amp; dok
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#8696a0]">
                  <span>{papMedia.length}</span>
                  <ChevronRight className="h-4 w-4" />
                </div>
              </button>

              <button
                type="button"
                onClick={handleNotifPress}
                className="flex w-full cursor-pointer items-center justify-between px-4 py-3.5 text-left transition hover:bg-[#2a3036]/70 active:bg-[#2a3036]"
              >
                <div className="flex items-center gap-3">
                  <Bell className="h-5 w-5 text-[#8696a0]" />
                  <span className="text-[14.5px] font-medium text-[#e9edef]">
                    Notifikasi
                  </span>
                </div>
                <span
                  className={`text-xs font-medium ${
                    notifLabel === 'Aktif'
                      ? 'text-[#00a884]'
                      : 'text-[#8696a0]'
                  }`}
                >
                  {notifLabel}
                </span>
              </button>

              <div className="flex items-center justify-between px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <Database className="h-5 w-5 text-[#8696a0]" />
                  <span className="text-[14.5px] font-medium text-[#e9edef]">
                    Penyimpanan lokal
                  </span>
                </div>
                <span className="text-xs text-[#8696a0]">
                  {storageSize} • {(messages || []).length} pesan
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Lightbox */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Preview foto"
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-[60] flex flex-col bg-black/95 backdrop-blur-sm"
        >
          <div className="flex items-center justify-end px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              title="Tutup"
              aria-label="Tutup preview foto"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#aebac1] transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div
            className="flex flex-1 items-center justify-center p-4"
            onClick={() => setLightboxImage(null)}
          >
            <img
              src={lightboxImage}
              alt="Preview"
              onClick={(e) => e.stopPropagation()}
              className="animate-message max-h-[85vh] max-w-[92vw] rounded-lg object-contain shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}
