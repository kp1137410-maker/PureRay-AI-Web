import React, { useState } from 'react';
import { X, Star, CheckCircle2 } from 'lucide-react';
import { LanguageMode } from '../types';
import { saveLocalFeedback } from '../utils/storage';

interface FeedbackModalProps {
  language: LanguageMode;
  onClose: () => void;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({ language, onClose }) => {
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveLocalFeedback({ rating, message: message.trim() });
    setSubmitted(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-white border border-[#E0E6E3] p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#12201B]">
              {language === 'hi' ? 'PureRay AI पर आपकी राय' : 'Share Feedback'}
            </h2>
            <p className="text-xs text-[#51615B] mt-0.5">
              {language === 'hi'
                ? 'आपके सुझाव हमें ऐप को और भरोसेमंद बनाने में मदद करते हैं'
                : 'Help us keep PureRay AI simple and accurate for families'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-[#51615B] hover:bg-[#F2F5F3]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="py-5 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-[#0F7A47] mx-auto" />
            <p className="text-sm font-semibold text-[#12201B]">
              {language === 'hi'
                ? '🙏 धन्यवाद! आपकी प्रतिक्रिया सहेजी गई है।'
                : 'Thank you! Your feedback has been noted locally.'}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-6 rounded-xl bg-[#0D6E52] text-white text-sm font-semibold"
            >
              {language === 'hi' ? 'बंद करें' : 'Done'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center justify-center gap-2 py-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`Rate ${star} stars`}
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl hover:bg-[#F4F7F5]"
                >
                  <Star
                    className={`w-7 h-7 ${
                      star <= rating
                        ? 'fill-[#D97706] text-[#D97706]'
                        : 'text-[#CBD5CE]'
                    }`}
                  />
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={400}
              placeholder={
                language === 'hi'
                  ? 'कोई सुझाव या समस्या लिखें...'
                  : 'Tell us what worked well or what we should improve...'
              }
              className="w-full rounded-xl border border-[#D4DDD8] bg-[#FAFBFB] px-3.5 py-2.5 text-sm text-[#12201B]"
            />
            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#0D6E52] hover:bg-[#095741] text-white text-sm font-semibold transition-colors"
            >
              {language === 'hi' ? 'सुझाव भेजें' : 'Submit Feedback'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
