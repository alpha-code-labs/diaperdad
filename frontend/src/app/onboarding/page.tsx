'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthContext, DadType } from '@/context/AuthContext';
import api from '@/lib/api';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

/* ────────────────────────────────────────────────────────────────────────────
   Types & Constants
   ──────────────────────────────────────────────────────────────────────────── */

interface DadTypeOption {
  value: DadType;
  label: string;
  description: string;
  emoji: string;
}

const DAD_TYPES: DadTypeOption[] = [
  {
    value: 'NEW_DAD',
    label: 'New Dad',
    description: 'Just started this amazing journey',
    emoji: '👶',
  },
  {
    value: 'EXPECTING',
    label: 'Expecting',
    description: 'Baby is on the way!',
    emoji: '🤰',
  },
  {
    value: 'EXPERIENCED_DAD',
    label: 'Experienced Dad',
    description: 'Been through it and happy to help',
    emoji: '💪',
  },
  {
    value: 'SINGLE_DAD',
    label: 'Single Dad',
    description: 'Rocking fatherhood solo',
    emoji: '🌟',
  },
  {
    value: 'STAY_AT_HOME_DAD',
    label: 'Stay-at-Home Dad',
    description: 'Full-time dad, full-time awesome',
    emoji: '🏠',
  },
  {
    value: 'WORKING_DAD',
    label: 'Working Dad',
    description: 'Balancing career and family',
    emoji: '💼',
  },
];

const AGE_BRACKETS = [
  { value: 'expecting', label: 'Expecting', description: 'Not born yet' },
  { value: '0-1', label: '0-1 years', description: 'Newborn / Infant' },
  { value: '1-3', label: '1-3 years', description: 'Toddler' },
  { value: '3-5', label: '3-5 years', description: 'Preschooler' },
  { value: '5-8', label: '5-8 years', description: 'Early School' },
  { value: '8-12', label: '8-12 years', description: 'Pre-teen' },
  { value: '12-15', label: '12-15 years', description: 'Early Teen' },
  { value: '15-18', label: '15-18 years', description: 'Teenager' },
  { value: '18+', label: '18+ years', description: 'Adult child' },
];

const TOTAL_STEPS = 3;

/* ────────────────────────────────────────────────────────────────────────────
   Component
   ──────────────────────────────────────────────────────────────────────────── */

export default function OnboardingPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading, updateUser } = useAuthContext();

  const [step, setStep] = useState(1);
  const [dadType, setDadType] = useState<DadType | ''>('');
  const [bio, setBio] = useState('');
  const [city, setCity] = useState('');
  const [childAgeBrackets, setChildAgeBrackets] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Protected route guard
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  const toggleAgeBracket = (value: string) => {
    setChildAgeBrackets((prev) =>
      prev.includes(value)
        ? prev.filter((v) => v !== value)
        : [...prev, value]
    );
  };

  const handleNext = () => {
    setError('');
    if (step === 1 && !dadType) {
      setError('Please select a dad type to continue.');
      return;
    }
    setStep((s) => Math.min(s + 1, TOTAL_STEPS));
  };

  const handleBack = () => {
    setError('');
    setStep((s) => Math.max(s - 1, 1));
  };

  const handleComplete = async () => {
    setError('');
    setIsSubmitting(true);

    try {
      const res = await api.put('/users/me', {
        dadType,
        bio: bio.trim() || undefined,
        city: city.trim() || undefined,
        childAgeBrackets: childAgeBrackets.length > 0 ? childAgeBrackets : undefined,
        onboardingComplete: true,
      });
      // Update auth context so dashboard onboarding guard sees the new dadType
      if (res.data?.data?.user) {
        updateUser(res.data.data.user);
      }
      router.push('/dashboard');
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as { response?: { data?: { message?: string } } };
        setError(
          axiosErr.response?.data?.message || 'Failed to save profile. Please try again.'
        );
      } else {
        setError('Failed to save profile. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Show loading while checking auth
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-dad-50 via-white to-gold-50 dark:from-night-900 dark:via-night-900 dark:to-night-800">
        <div className="animate-spin h-8 w-8 border-4 border-dad-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-dad-50 via-white to-gold-50 dark:from-night-900 dark:via-night-900 dark:to-night-800 px-4 py-12">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2.5 mb-6">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-dad-600 to-dad-800 flex items-center justify-center">
              <span className="text-white font-bold text-lg">D</span>
            </div>
            <span className="text-xl font-heading font-bold text-gray-900 dark:text-gray-100">
              Dad<span className="text-dad-600 dark:text-violet-400">Space</span>
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-heading font-bold text-gray-900 dark:text-gray-100">
            Welcome{user?.displayName ? `, ${user.displayName}` : ''}!
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-2">
            Let us personalise your experience. This only takes a minute.
          </p>
        </div>

        {/* Progress Indicator */}
        <div className="mb-10">
          <div className="flex items-center justify-between mb-3">
            {Array.from({ length: TOTAL_STEPS }).map((_, i) => {
              const stepNum = i + 1;
              const isActive = stepNum === step;
              const isCompleted = stepNum < step;

              return (
                <div key={stepNum} className="flex items-center flex-1">
                  <div
                    className={`
                      flex-shrink-0 h-10 w-10 rounded-full flex items-center justify-center font-semibold text-sm transition-all duration-300
                      ${isCompleted ? 'bg-sage-500 text-white' : ''}
                      ${isActive ? 'bg-dad-600 dark:bg-violet-600 text-white ring-4 ring-dad-200 dark:ring-violet-500/30' : ''}
                      ${!isActive && !isCompleted ? 'bg-gray-200 dark:bg-night-600 text-gray-500 dark:text-gray-400' : ''}
                    `}
                  >
                    {isCompleted ? (
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                      </svg>
                    ) : (
                      stepNum
                    )}
                  </div>
                  {stepNum < TOTAL_STEPS && (
                    <div
                      className={`flex-1 h-1 mx-3 rounded-full transition-colors duration-300 ${
                        isCompleted ? 'bg-sage-400' : 'bg-gray-200'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-xs font-medium text-gray-500">
            <span className={step >= 1 ? 'text-dad-600 dark:text-violet-400' : ''}>Dad Type</span>
            <span className={step >= 2 ? 'text-dad-600 dark:text-violet-400' : ''}>About You</span>
            <span className={step >= 3 ? 'text-dad-600 dark:text-violet-400' : ''}>Your Children</span>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 px-4 py-3 text-sm text-red-700 dark:text-red-400 mb-6">
            {error}
          </div>
        )}

        {/* Step Content */}
        <div className="bg-white dark:bg-night-800 rounded-2xl shadow-card border border-gray-100 dark:border-night-600 p-8">
          {/* ── Step 1: Dad Type ──────────────────────────────────── */}
          {step === 1 && (
            <div>
              <h2 className="text-lg font-heading font-semibold text-gray-900 dark:text-gray-100 mb-2">
                What kind of dad are you?
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
                This helps us tailor content and connect you with the right groups.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {DAD_TYPES.map((dt) => {
                  const isSelected = dadType === dt.value;
                  return (
                    <button
                      key={dt.value}
                      type="button"
                      onClick={() => setDadType(dt.value)}
                      className={`
                        relative text-left p-5 rounded-xl border-2 transition-all duration-200
                        ${
                          isSelected
                            ? 'border-dad-500 dark:border-violet-500 bg-dad-50 dark:bg-violet-900/30 ring-2 ring-dad-200 dark:ring-violet-500/30'
                            : 'border-gray-200 dark:border-night-600 bg-white dark:bg-night-800 hover:border-gray-300 hover:bg-gray-50 dark:hover:bg-night-700'
                        }
                      `}
                    >
                      {isSelected && (
                        <div className="absolute top-3 right-3">
                          <svg className="h-5 w-5 text-dad-600" fill="currentColor" viewBox="0 0 20 20">
                            <path
                              fillRule="evenodd"
                              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"
                              clipRule="evenodd"
                            />
                          </svg>
                        </div>
                      )}
                      <div className="text-2xl mb-2">{dt.emoji}</div>
                      <div className="font-semibold text-gray-900 dark:text-gray-100">{dt.label}</div>
                      <div className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{dt.description}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── Step 2: Bio & City ────────────────────────────────── */}
          {step === 2 && (
            <div>
              <h2 className="text-lg font-heading font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Tell us about yourself
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
                Optional but helps other dads connect with you. You can always update this later.
              </p>

              <div className="space-y-5">
                <div className="w-full">
                  <label
                    htmlFor="bio"
                    className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                  >
                    Short Bio
                  </label>
                  <textarea
                    id="bio"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={4}
                    maxLength={300}
                    placeholder="e.g., First-time dad from Mumbai. Love cricket, cooking, and bedtime stories."
                    className="block w-full rounded-lg border border-gray-300 dark:border-night-500 px-3.5 py-2.5 text-gray-900 dark:text-gray-100 text-sm placeholder:text-gray-400 dark:placeholder:text-gray-500 transition-colors duration-150 focus:border-dad-500 dark:focus:border-violet-500 focus:ring-2 focus:ring-dad-200 dark:focus:ring-violet-500/30 focus:outline-none bg-white dark:bg-night-800 resize-none"
                  />
                  <p className="mt-1 text-xs text-gray-400 dark:text-gray-500 text-right">
                    {bio.length}/300
                  </p>
                </div>

                <Input
                  label="City"
                  type="text"
                  placeholder="e.g., Mumbai, Delhi, Bangalore"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  autoComplete="address-level2"
                />
              </div>
            </div>
          )}

          {/* ── Step 3: Child Age Brackets ────────────────────────── */}
          {step === 3 && (
            <div>
              <h2 className="text-lg font-heading font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Your children&apos;s age range
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
                Select all that apply. This helps us recommend relevant content and groups.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {AGE_BRACKETS.map((bracket) => {
                  const isSelected = childAgeBrackets.includes(bracket.value);
                  return (
                    <button
                      key={bracket.value}
                      type="button"
                      onClick={() => toggleAgeBracket(bracket.value)}
                      className={`
                        text-left p-4 rounded-xl border-2 transition-all duration-200
                        ${
                          isSelected
                            ? 'border-dad-500 dark:border-violet-500 bg-dad-50 dark:bg-violet-900/30 ring-1 ring-dad-200 dark:ring-violet-500/30'
                            : 'border-gray-200 dark:border-night-600 bg-white dark:bg-night-800 hover:border-gray-300 hover:bg-gray-50 dark:hover:bg-night-700'
                        }
                      `}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                            {bracket.label}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                            {bracket.description}
                          </div>
                        </div>
                        {isSelected && (
                          <svg className="h-5 w-5 text-dad-600 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                            <path
                              fillRule="evenodd"
                              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"
                              clipRule="evenodd"
                            />
                          </svg>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {childAgeBrackets.length === 0 && (
                <p className="mt-4 text-sm text-gray-400 dark:text-gray-500 text-center">
                  You can skip this step and add it later from your profile.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between mt-8">
          {step > 1 ? (
            <Button variant="ghost" size="lg" onClick={handleBack}>
              <svg className="h-4 w-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
              </svg>
              Back
            </Button>
          ) : (
            <div />
          )}

          {step < TOTAL_STEPS ? (
            <Button
              size="lg"
              onClick={handleNext}
              className="bg-dad-600 dark:bg-violet-600 hover:bg-dad-700 dark:hover:bg-violet-700 focus:ring-dad-300"
            >
              Continue
              <svg className="h-4 w-4 ml-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </Button>
          ) : (
            <Button
              size="lg"
              onClick={handleComplete}
              loading={isSubmitting}
              className="bg-sage-600 hover:bg-sage-700 focus:ring-sage-300"
            >
              Complete Setup
              <svg className="h-4 w-4 ml-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
              </svg>
            </Button>
          )}
        </div>

        {/* Skip */}
        <div className="text-center mt-4">
          <button
            type="button"
            onClick={() => router.push('/dashboard')}
            className="text-sm text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-400 transition-colors"
          >
            Skip for now
          </button>
        </div>
      </div>
    </div>
  );
}
