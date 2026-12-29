import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, Image as ImageIcon, X, AlertCircle } from 'lucide-react';
import { LanguageMode } from '../types';
import { PreparedImage, prepareImageFromDataUrl, readFileAsDataUrl } from '../utils/image';

interface CameraCaptureProps {
  language: LanguageMode;
  value: PreparedImage | null;
  onChange: (image: PreparedImage | null) => void;
  guideLabelEn: string;
  guideLabelHi: string;
  disabled?: boolean;
  onAutoReady?: (image: PreparedImage) => void;
}

export const CameraCapture: React.FC<CameraCaptureProps> = ({
  language,
  value,
  onChange,
  guideLabelEn,
  guideLabelHi,
  disabled = false,
  onAutoReady,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCameraRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => stopStream();
  }, [stopStream]);

  const startCamera = useCallback(
    async (mode: 'environment' | 'user') => {
      setCameraError(null);
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        nativeCameraRef.current?.click();
        return;
      }

      stopStream();
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });
        streamRef.current = stream;
        setCameraActive(true);
        requestAnimationFrame(() => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play().catch(() => {});
          }
        });
      } catch {
        setCameraError(
          language === 'hi'
            ? 'लाइव कैमरा नहीं खुल सका। कृपया अनुमति दें या "गैलरी से फोटो चुनें" का उपयोग करें।'
            : 'Camera permission was blocked. Please allow camera access or tap "Upload from Gallery".'
        );
      }
    },
    [language, stopStream]
  );

  const handleCaptureFrame = async () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;

    setProcessing(true);
    setCameraError(null);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not capture frame.');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
      const prepared = await prepareImageFromDataUrl(dataUrl);
      stopStream();
      onChange(prepared);
      onAutoReady?.(prepared);
    } catch {
      setCameraError(
        language === 'hi'
          ? 'फोटो कैप्चर नहीं हो सकी। कृपया दोबारा कोशिश करें।'
          : 'Could not capture photo. Please try again.'
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setCameraError(
        language === 'hi'
          ? 'कृपया केवल फोटो (JPG, PNG, WebP) चुनें।'
          : 'Please choose a valid photo (JPG, PNG, or WebP).'
      );
      return;
    }

    setProcessing(true);
    setCameraError(null);
    try {
      const rawUrl = await readFileAsDataUrl(file);
      const prepared = await prepareImageFromDataUrl(rawUrl);
      stopStream();
      onChange(prepared);
      onAutoReady?.(prepared);
    } catch {
      setCameraError(
        language === 'hi'
          ? 'फोटो लोड नहीं हो सकी। दूसरी फोटो चुनें।'
          : 'Could not read this image. Please try another photo.'
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleFlipCamera = () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    startCamera(next);
  };

  const showEn = language === 'both' || language === 'en';
  const showHi = language === 'both' || language === 'hi';

  return (
    <div className="space-y-3">
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
        disabled={disabled}
      />
      <input
        ref={nativeCameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileSelect}
        className="hidden"
        disabled={disabled}
      />

      {value ? (
        <div className="overflow-hidden rounded-2xl border border-[#DCE3DF] bg-[#0F1815]">
          <img
            src={value.dataUrl}
            alt="Selected photo ready for scanning"
            className="w-full max-h-[340px] object-contain mx-auto bg-[#0F1815]"
          />
          {!disabled && (
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-white border-t border-[#E0E6E3]">
              <button
                type="button"
                onClick={() => onChange(null)}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#12201B] bg-[#F1F4F2] hover:bg-[#E4EBE7] rounded-xl transition-colors whitespace-nowrap"
              >
                <X className="w-4 h-4" />
                {language === 'hi' ? 'दूसरी फोटो' : 'Retake'}
              </button>
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#0D6E52] hover:bg-[#EAF7F0] rounded-xl transition-colors whitespace-nowrap"
              >
                <ImageIcon className="w-4 h-4" />
                {language === 'hi' ? 'गैलरी से बदलें' : 'Gallery'}
              </button>
            </div>
          )}
        </div>
      ) : cameraActive ? (
        <div className="overflow-hidden rounded-2xl border border-[#1B2C26] bg-[#0D1512]">
          <div className="relative aspect-[4/3] w-full bg-black overflow-hidden">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
            {/* Clean Google Lens style corner brackets */}
            <div className="pointer-events-none absolute inset-7 sm:inset-10">
              <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-white rounded-tl-xl" />
              <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-white rounded-tr-xl" />
              <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-white rounded-bl-xl" />
              <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-white rounded-br-xl" />
            </div>
            <div className="pointer-events-none absolute bottom-3 inset-x-4 flex justify-center">
              <p className="text-center text-xs sm:text-sm font-medium text-white bg-black/65 px-3.5 py-1.5 rounded-lg">
                {showHi && guideLabelHi}
                {showEn && showHi ? ' · ' : ''}
                {showEn && guideLabelEn}
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 p-3.5 bg-[#0F1B17]">
            <button
              type="button"
              onClick={stopStream}
              className="min-h-[48px] px-4 text-sm font-medium text-white/90 hover:text-white rounded-xl hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              {language === 'hi' ? 'बंद करें' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={handleCaptureFrame}
              disabled={processing}
              className="min-h-[54px] flex-1 max-w-[230px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-[#09523D] bg-white hover:bg-[#EAF7F0] rounded-xl transition-colors active:scale-[0.98] whitespace-nowrap"
            >
              <Camera className="w-5 h-5" />
              {processing
                ? language === 'hi'
                  ? 'ले रहे हैं...'
                  : 'Capturing...'
                : language === 'hi'
                  ? 'फोटो खींचें'
                  : 'Capture Photo'}
            </button>
            <button
              type="button"
              onClick={handleFlipCamera}
              aria-label="Switch camera"
              className="min-h-[48px] min-w-[48px] inline-flex items-center justify-center text-white/90 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
            >
              <RefreshCw className="w-5 h-5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#DCE3DF] bg-white p-5 sm:p-7">
          {/* Lens-style reticle preview */}
          <div className="mx-auto mb-5 max-w-sm rounded-2xl bg-[#F4F8F6] border border-dashed border-[#B7CBC2] px-5 py-6 text-center">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-[#EAF7F0] text-[#0D6E52] flex items-center justify-center mb-3">
              <Camera className="w-7 h-7" />
            </div>
            {showHi && (
              <p className="text-sm sm:text-base font-semibold text-[#12201B]">
                {guideLabelHi}
              </p>
            )}
            {showEn && (
              <p className={`text-xs sm:text-sm ${showHi ? 'text-[#51615B] mt-1' : 'font-semibold text-[#12201B]'}`}>
                {guideLabelEn}
              </p>
            )}
          </div>

          {/* BOTH prominent Camera + Gallery buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => startCamera(facingMode)}
              disabled={disabled || processing}
              className="min-h-[58px] inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-2xl bg-[#0D6E52] hover:bg-[#095741] text-white text-sm sm:text-base font-semibold transition-colors active:scale-[0.98]"
            >
              <Camera className="w-5 h-5 shrink-0" />
              <span>
                {language === 'hi'
                  ? 'कैमरा से स्कैन करें'
                  : language === 'en'
                    ? 'Scan with Camera'
                    : 'कैमरा से स्कैन · Camera'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              disabled={disabled || processing}
              className="min-h-[58px] inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-2xl bg-[#EAF7F0] hover:bg-[#D7EFE2] border border-[#BBE5CE] text-[#0D6E52] text-sm sm:text-base font-semibold transition-colors active:scale-[0.98]"
            >
              <ImageIcon className="w-5 h-5 shrink-0" />
              <span>
                {processing
                  ? language === 'hi'
                    ? 'फोटो खुल रही...'
                    : 'Loading...'
                  : language === 'hi'
                    ? 'गैलरी से फोटो चुनें'
                    : language === 'en'
                      ? 'Upload from Gallery'
                      : 'गैलरी से फोटो चुनें · Gallery'}
              </span>
            </button>
          </div>
        </div>
      )}

      {cameraError && (
        <div className="flex items-start gap-2.5 rounded-xl bg-[#FDF0F0] border border-[#F3CACA] px-4 py-3 text-sm text-[#991B1B]">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <p>{cameraError}</p>
        </div>
      )}
    </div>
  );
};
