import { useState } from 'react';
import { Star, CheckCircle, MessageCircle } from 'lucide-react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const stars = [
  { value: 1, label: 'Terrible' },
  { value: 2, label: 'Poor' },
  { value: 3, label: 'Okay' },
  { value: 4, label: 'Good' },
  { value: 5, label: 'Excellent' },
];

const categories = [
  { value: 'food', label: 'Food Quality' },
  { value: 'service', label: 'Service' },
  { value: 'ambience', label: 'Ambience' },
  { value: 'overall', label: 'Overall Experience' },
];

export default function Feedback() {
  const [step, setStep] = useState<'rating' | 'details' | 'success'>('rating');
  const [rating, setRating] = useState<number>(0);
  const [category, setCategory] = useState<'food' | 'service' | 'ambience' | 'overall'>('overall');
  const [comment, setComment] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderId, setOrderId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await axios.post(`${API}/api/v1/feedback`, {
        orderId: orderId || undefined,
        customerName,
        customerPhone: customerPhone || undefined,
        rating,
        comment: comment || undefined,
        category,
        isPublic: true,
      });
      setStep('success');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to submit feedback. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (step === 'success') {
    return (
      <div className="min-h-screen bg-slate-50 p-6 flex flex-col items-center justify-center">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-6">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Thank You!</h1>
          <p className="text-slate-600 mb-6">
            Your feedback has been submitted. It helps us improve BTS Restaurant.
          </p>
          <button
            onClick={() => {
              setStep('rating');
              setRating(0);
              setComment('');
            }}
            className="px-6 py-3 bg-slate-900 text-white rounded-lg font-medium hover:bg-slate-800 transition"
          >
            Submit Another Feedback
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-2xl mx-auto">
        <div className="mb-8 flex items-center gap-3">
          <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
            <MessageCircle className="w-5 h-5 text-purple-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">We Value Your Feedback</h1>
            <p className="text-slate-600 text-sm">Help us improve your experience at BTS Restaurant</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          {/* Step 1: Rating */}
          <div className="mb-8">
            <h2 className="text-lg font-bold text-slate-900 mb-4">How was your experience?</h2>
            <div className="flex justify-center gap-2">
              {stars.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => setRating(s.value)}
                  className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold transition ${
                    rating >= s.value
                      ? 'bg-amber-100 text-amber-600 border border-amber-300'
                      : 'bg-white text-slate-400 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Star className="w-5 h-5" />
                </button>
              ))}
            </div>
            <p className="mt-3 text-sm text-slate-500 text-center">
              {rating ? stars.find((s) => s.value === rating)?.label : 'Select a rating'}
            </p>
          </div>

          {/* Step 2: Details */}
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                What would you like to rate?
              </label>
              <div className="flex gap-2">
                {categories.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setCategory(c.value as any)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                      category === c.value
                        ? 'bg-purple-50 text-purple-700 border border-purple-200'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Your Name
              </label>
              <input
                type="text"
                placeholder="Your name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-slate-200 bg-slate-50 text-slate-900 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Phone (for WhatsApp bill)
              </label>
              <input
                type="tel"
                placeholder="+91 98765 43210"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-slate-200 bg-slate-50 text-slate-900 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Order Number (optional)
              </label>
              <input
                type="text"
                placeholder="e.g. ORD-1024"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-slate-200 bg-slate-50 text-slate-900 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Your Comments
              </label>
              <textarea
                rows={4}
                placeholder="Tell us about your experience..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-slate-200 bg-slate-50 text-slate-900 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
              />
            </div>

            <div className="pt-4 flex justify-end">
              <button
                type="submit"
                onClick={handleSubmit}
                disabled={!rating || !customerName || submitting}
                className="px-8 py-3 bg-slate-900 text-white rounded-lg font-bold hover:bg-purple-900 disabled:bg-slate-400 transition"
              >
                {submitting ? 'Submitting...' : 'Submit Feedback'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
