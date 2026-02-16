'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { FiSave, FiAlertTriangle, FiTrash2, FiArrowLeft } from 'react-icons/fi';
import api from '@/lib/api';
import { extractValidationErrors } from '@/lib/validationErrors';
import { useAuthContext, type DadType } from '@/context/AuthContext';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Modal from '@/components/ui/Modal';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Link from 'next/link';

/* ── Types ──────────────────────────────────────────────────────── */

type AvatarSelection = 'svg' | 'upload' | 'google' | 'initial';

interface ProfileFormData {
  displayName: string;
  bio: string;
  avatarUrl: string;
  avatarType: string;
  avatarSvgKey: string;
  city: string;
  childAgeBracket: string;
  dadType: DadType | '';
}

interface SettingsFormData {
  emailNotifications: boolean;
  anonymousPostingDefault: boolean;
  isProfilePublic: boolean;
}

/* ── Constants ──────────────────────────────────────────────────── */

const DAD_TYPE_OPTIONS: { value: DadType; label: string }[] = [
  { value: 'NEW_DAD', label: 'New Dad' },
  { value: 'EXPERIENCED_DAD', label: 'Experienced Dad' },
  { value: 'SINGLE_DAD', label: 'Single Dad' },
  { value: 'STAY_AT_HOME_DAD', label: 'Stay-at-Home Dad' },
  { value: 'WORKING_DAD', label: 'Working Dad' },
  { value: 'EXPECTING', label: 'Expecting' },
];

const PRESET_AVATARS = [
  { src: '/avatars/dad-1.svg', label: 'Coffee Dad' },
  { src: '/avatars/dad-2.svg', label: 'Cap Dad' },
  { src: '/avatars/dad-3.svg', label: 'Beard Dad' },
  { src: '/avatars/dad-4.svg', label: 'Office Dad' },
  { src: '/avatars/dad-5.svg', label: 'Baby Dad' },
];

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '') || 'http://localhost:4000';

const CHILD_AGE_OPTIONS = [
  { value: '', label: 'Select age bracket' },
  { value: 'expecting', label: 'Expecting' },
  { value: '0-1', label: '0-1 years' },
  { value: '1-3', label: '1-3 years' },
  { value: '3-5', label: '3-5 years' },
  { value: '5-10', label: '5-10 years' },
  { value: '10-13', label: '10-13 years' },
  { value: '13-18', label: '13-18 years' },
  { value: '18+', label: '18+ years' },
  { value: 'multiple', label: 'Multiple age groups' },
];

/* ── Page ───────────────────────────────────────────────────────── */

export default function ProfileSettingsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading, logout, updateUser } = useAuthContext();

  // Profile form
  const [profileForm, setProfileForm] = useState<ProfileFormData>({
    displayName: '',
    bio: '',
    avatarUrl: '',
    avatarType: '',
    avatarSvgKey: '',
    city: '',
    childAgeBracket: '',
    dadType: '',
  });

  // Settings form
  const [settingsForm, setSettingsForm] = useState<SettingsFormData>({
    emailNotifications: true,
    anonymousPostingDefault: false,
    isProfilePublic: true,
  });

  // UI state
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  // Avatar state
  const [avatarSelection, setAvatarSelection] = useState<AvatarSelection>('initial');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const avatarFileRef = useRef<HTMLInputElement>(null);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  /* ── Redirect if not authenticated ───────────────────────────── */

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  /* ── Fetch current profile and settings ──────────────────────── */

  useEffect(() => {
    if (!isAuthenticated) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        // Fetch profile
        const profileRes = await api.get<{
          data: {
            user: {
              displayName: string;
              bio?: string;
              avatar?: string;
              avatarUrl?: string;
              avatarType?: string;
              avatarSvgKey?: string;
              city?: string;
              childAgeBracket?: string;
              dadType?: DadType;
              isProfilePublic?: boolean;
            };
          };
        }>('/auth/me');
        const profileData = profileRes.data?.data?.user ?? profileRes.data?.data as unknown as {
          displayName: string; bio?: string; avatar?: string; avatarUrl?: string;
          avatarType?: string; avatarSvgKey?: string;
          city?: string; childAgeBracket?: string; dadType?: DadType;
          isProfilePublic?: boolean;
        };

        const fetchedAvatarType = profileData?.avatarType ?? '';
        const fetchedSvgKey = profileData?.avatarSvgKey ?? '';
        const fetchedAvatarUrl = profileData?.avatarUrl ?? '';

        setProfileForm({
          displayName: profileData?.displayName ?? user?.displayName ?? '',
          bio: profileData?.bio ?? '',
          avatarUrl: fetchedAvatarUrl,
          avatarType: fetchedAvatarType,
          avatarSvgKey: fetchedSvgKey,
          city: profileData?.city ?? '',
          childAgeBracket: profileData?.childAgeBracket ?? '',
          dadType: profileData?.dadType ?? user?.dadType ?? '',
        });

        // Initialize avatar selection from profile data
        if (fetchedAvatarType === 'UPLOAD') {
          setAvatarSelection('upload');
          setAvatarPreview(fetchedAvatarUrl ? `${API_BASE}${fetchedAvatarUrl}` : null);
        } else if (fetchedAvatarType === 'SVG') {
          setAvatarSelection('svg');
        } else if (fetchedAvatarType === 'GOOGLE') {
          setAvatarSelection('google');
        } else {
          setAvatarSelection('initial');
        }

        // Fetch settings
        try {
          const settingsRes = await api.get<{
            data: {
              emailNotifications?: boolean;
              anonymousPostingDefault?: boolean;
              isProfilePublic?: boolean;
            };
          }>('/users/me/settings');
          const settingsData = settingsRes.data?.data ?? settingsRes.data;

          setSettingsForm({
            emailNotifications: settingsData?.emailNotifications ?? true,
            anonymousPostingDefault: settingsData?.anonymousPostingDefault ?? false,
            isProfilePublic: settingsData?.isProfilePublic ?? profileData?.isProfilePublic ?? true,
          });
        } catch {
          // Settings endpoint may not exist yet - use defaults
        }
      } catch {
        // Fall back to auth context
        if (user) {
          setProfileForm({
            displayName: user.displayName,
            bio: '',
            avatarUrl: '',
            avatarType: user.avatarType ?? '',
            avatarSvgKey: user.avatarSvgKey ?? '',
            city: '',
            childAgeBracket: '',
            dadType: user.dadType ?? '',
          });
          if (user.avatarType === 'SVG') setAvatarSelection('svg');
          else if (user.avatarType === 'UPLOAD') setAvatarSelection('upload');
          else if (user.avatarType === 'GOOGLE') setAvatarSelection('google');
          else setAvatarSelection('initial');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [isAuthenticated, user]);

  /* ── Form handlers ───────────────────────────────────────────── */

  const handleProfileChange = (
    field: keyof ProfileFormData,
    value: string
  ) => {
    setProfileForm((prev) => ({ ...prev, [field]: value }));
    setSaveSuccess(false);
    setSaveError(null);
  };

  const handleSettingsToggle = (field: keyof SettingsFormData) => {
    setSettingsForm((prev) => ({ ...prev, [field]: !prev[field] }));
    setSaveSuccess(false);
    setSaveError(null);
  };

  /* ── Avatar handlers ────────────────────────────────────────── */

  const handleSelectSvg = (svgKey: string) => {
    setAvatarSelection('svg');
    setProfileForm((prev) => ({ ...prev, avatarSvgKey: svgKey }));
    setAvatarFile(null);
    setAvatarPreview(null);
    if (avatarFileRef.current) avatarFileRef.current.value = '';
    setSaveSuccess(false);
    setSaveError(null);
  };

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarSelection('upload');
    setProfileForm((prev) => ({ ...prev, avatarSvgKey: '' }));
    const reader = new FileReader();
    reader.onloadend = () => setAvatarPreview(reader.result as string);
    reader.readAsDataURL(file);
    setSaveSuccess(false);
    setSaveError(null);
  };

  const handleRemoveAvatarFile = () => {
    setAvatarFile(null);
    setAvatarPreview(null);
    if (avatarFileRef.current) avatarFileRef.current.value = '';
    // If they had an upload before, fall back to initial
    setAvatarSelection('initial');
    setSaveSuccess(false);
    setSaveError(null);
  };

  const handleSelectGoogle = () => {
    setAvatarSelection('google');
    setProfileForm((prev) => ({ ...prev, avatarSvgKey: '' }));
    setAvatarFile(null);
    setAvatarPreview(null);
    if (avatarFileRef.current) avatarFileRef.current.value = '';
    setSaveSuccess(false);
    setSaveError(null);
  };

  const handleResetToInitials = () => {
    setAvatarSelection('initial');
    setProfileForm((prev) => ({ ...prev, avatarSvgKey: '' }));
    setAvatarFile(null);
    setAvatarPreview(null);
    if (avatarFileRef.current) avatarFileRef.current.value = '';
    setSaveSuccess(false);
    setSaveError(null);
  };

  // Detect if user has a Google avatar available
  const hasGoogleAvatar = user?.avatarType === 'GOOGLE' || (
    user?.avatar && user.avatar.startsWith('http')
  );

  /* ── Save ────────────────────────────────────────────────────── */

  const handleSave = async () => {
    if (!profileForm.displayName.trim()) {
      setSaveError('Display name is required.');
      return;
    }

    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);
    setFieldErrors({});

    try {
      // Save profile via FormData (supports file upload)
      const formData = new FormData();
      formData.append('displayName', profileForm.displayName.trim());
      formData.append('bio', profileForm.bio.trim());
      formData.append('city', profileForm.city.trim());
      formData.append('childAgeBracket', profileForm.childAgeBracket);
      if (profileForm.dadType) formData.append('dadType', profileForm.dadType);

      // Avatar type
      const avatarTypeMap: Record<AvatarSelection, string> = {
        svg: 'SVG', upload: 'UPLOAD', google: 'GOOGLE', initial: 'INITIAL',
      };
      formData.append('avatarType', avatarTypeMap[avatarSelection]);

      if (avatarSelection === 'svg' && profileForm.avatarSvgKey) {
        formData.append('avatarSvgKey', profileForm.avatarSvgKey);
      }
      if (avatarSelection === 'upload' && avatarFile) {
        formData.append('avatar', avatarFile);
      }

      const profileRes = await api.put('/users/me', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      // Save settings
      await api.put('/users/me/settings', {
        emailNotifications: settingsForm.emailNotifications,
        anonymousPostingDefault: settingsForm.anonymousPostingDefault,
        isProfilePublic: settingsForm.isProfilePublic,
      });

      // Update auth context so header avatar refreshes immediately
      const updatedUser = profileRes.data?.data?.user;
      if (updatedUser && user) {
        updateUser({ ...user, ...updatedUser });
      }

      // Redirect to dashboard
      router.push('/dashboard');
    } catch (err: unknown) {
      const result = extractValidationErrors(err, 'Failed to save settings. Please try again.');
      if (Object.keys(result.fieldErrors).length > 0) {
        setFieldErrors(result.fieldErrors);
      }
      if (result.message) {
        setSaveError(result.message);
      }
    } finally {
      setSaving(false);
    }
  };

  /* ── Delete account ──────────────────────────────────────────── */

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'DELETE') return;

    setDeleting(true);
    try {
      await api.delete('/users/me');
      await logout();
      router.push('/');
    } catch {
      setSaveError('Failed to delete account. Please try again or contact support.');
      setDeleteModalOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  /* ── Auth loading gate ───────────────────────────────────────── */

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!isAuthenticated) return null;

  /* ── Render ──────────────────────────────────────────────────── */

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="mb-6">
        <Link
          href="/profile"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors mb-4"
        >
          <FiArrowLeft size={14} />
          Back to Profile
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Profile Settings</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Manage your profile information and preferences.
        </p>
      </div>

      {/* Success / Error Messages */}
      {saveSuccess && (
        <div className="mb-6 rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3">
          <p className="text-sm font-medium text-emerald-700">
            Settings saved successfully!
          </p>
        </div>
      )}
      {saveError && (
        <div className="mb-6 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 px-4 py-3">
          <p className="text-sm font-medium text-red-700 dark:text-red-400">{saveError}</p>
        </div>
      )}

      {/* Profile Information */}
      <Card className="p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
          Profile Information
        </h2>
        <div className="space-y-4">
          <Input
            label="Display Name"
            value={profileForm.displayName}
            onChange={(e) => handleProfileChange('displayName', e.target.value)}
            placeholder="Your display name"
            error={fieldErrors.displayName}
          />

          <div className="w-full">
            <label
              htmlFor="bio"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
            >
              Bio
            </label>
            <textarea
              id="bio"
              value={profileForm.bio}
              onChange={(e) => handleProfileChange('bio', e.target.value)}
              placeholder="Tell other dads a little about yourself..."
              rows={3}
              maxLength={500}
              className={`block w-full rounded-lg border px-3.5 py-2.5 text-gray-900 dark:text-gray-100 text-sm placeholder:text-gray-400 dark:placeholder:text-gray-500 transition-colors duration-150 focus:outline-none resize-none dark:bg-night-800 ${
                fieldErrors.bio
                  ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-200'
                  : 'border-gray-300 dark:border-night-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-200'
              }`}
            />
            {fieldErrors.bio && (
              <p className="mt-1.5 text-sm text-red-500 dark:text-red-400">{fieldErrors.bio}</p>
            )}
            <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
              {profileForm.bio.length}/500 characters
            </p>
          </div>

          <div className="w-full">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Choose your avatar
            </label>

            {/* SVG Presets */}
            <div className={`flex flex-wrap gap-3 ${avatarSelection !== 'svg' ? 'opacity-50' : ''} transition-opacity`}>
              {PRESET_AVATARS.map((avatar) => {
                const svgKey = avatar.src.replace('/avatars/', '').replace('.svg', '');
                const isSelected = avatarSelection === 'svg' && profileForm.avatarSvgKey === svgKey;
                return (
                  <button
                    key={avatar.src}
                    type="button"
                    aria-label={avatar.label}
                    onClick={() => handleSelectSvg(svgKey)}
                    className={`
                      relative h-16 w-16 rounded-full overflow-hidden flex-shrink-0
                      transition-all duration-150 focus:outline-none
                      ${isSelected
                        ? 'ring-3 ring-blue-500 ring-offset-2'
                        : 'ring-2 ring-gray-200 hover:ring-gray-300'}
                    `.trim()}
                  >
                    <img
                      src={avatar.src}
                      alt={avatar.label}
                      className="h-full w-full object-cover"
                    />
                    {isSelected && (
                      <div className="absolute inset-0 flex items-center justify-center bg-blue-500/20">
                        <svg className="h-5 w-5 text-white drop-shadow" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* OR Divider */}
            <div className="flex items-center gap-3 my-4">
              <div className="flex-1 h-px bg-gray-200 dark:bg-night-600" />
              <span className="text-xs text-gray-400 dark:text-gray-500 uppercase">or</span>
              <div className="flex-1 h-px bg-gray-200 dark:bg-night-600" />
            </div>

            {/* Upload Custom Image */}
            <div className={`${avatarSelection !== 'upload' && !avatarPreview ? 'opacity-70' : ''} transition-opacity`}>
              {avatarPreview ? (
                <div className="flex items-center gap-4">
                  <div className={`relative h-20 w-20 rounded-full overflow-hidden flex-shrink-0 ${
                    avatarSelection === 'upload' ? 'ring-3 ring-blue-500 ring-offset-2' : 'ring-2 ring-gray-200'
                  }`}>
                    <img src={avatarPreview} alt="Avatar preview" className="h-full w-full object-cover" />
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => avatarFileRef.current?.click()}
                      className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                    >
                      Change image
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveAvatarFile}
                      className="text-sm text-red-500 hover:text-red-600"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => avatarFileRef.current?.click()}
                  className="
                    w-full h-20 rounded-lg border-2 border-dashed border-gray-300
                    flex items-center justify-center gap-3
                    text-gray-400 hover:text-gray-500 hover:border-gray-400
                    transition-colors duration-150 cursor-pointer
                  "
                >
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z" />
                  </svg>
                  <span className="text-sm">Upload a custom photo</span>
                </button>
              )}
              <input
                ref={avatarFileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleAvatarFileChange}
                className="hidden"
              />
              <p className="mt-1.5 text-xs text-gray-400 dark:text-gray-500">
                JPEG, PNG, WebP or GIF. Max 5 MB.
              </p>
            </div>

            {/* Google Avatar Option */}
            {hasGoogleAvatar && (
              <>
                <div className="flex items-center gap-3 my-3">
                  <div className="flex-1 h-px bg-gray-200 dark:bg-night-600" />
                  <span className="text-xs text-gray-400 dark:text-gray-500 uppercase">or</span>
                  <div className="flex-1 h-px bg-gray-200 dark:bg-night-600" />
                </div>
                <button
                  type="button"
                  onClick={handleSelectGoogle}
                  className={`
                    flex items-center gap-3 px-4 py-2.5 rounded-lg border w-full
                    transition-all duration-150
                    ${avatarSelection === 'google'
                      ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200'
                      : 'border-gray-200 hover:border-gray-300 opacity-70'}
                  `.trim()}
                >
                  {user?.avatar && user.avatar.startsWith('http') && (
                    <img
                      src={user.avatar}
                      alt="Google avatar"
                      className="h-10 w-10 rounded-full object-cover"
                    />
                  )}
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Use Google Photo</span>
                  {avatarSelection === 'google' && (
                    <svg className="h-4 w-4 text-blue-500 ml-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </button>
              </>
            )}

            {/* Reset to Initials */}
            {avatarSelection !== 'initial' && (
              <button
                type="button"
                onClick={handleResetToInitials}
                className="mt-3 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 underline"
              >
                Remove avatar (use initials)
              </button>
            )}
          </div>

          <Input
            label="City"
            value={profileForm.city}
            onChange={(e) => handleProfileChange('city', e.target.value)}
            placeholder="Your city"
            error={fieldErrors.city}
          />

          <div className="w-full">
            <label
              htmlFor="childAgeBracket"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
            >
              Child Age Bracket
            </label>
            <select
              id="childAgeBracket"
              value={profileForm.childAgeBracket}
              onChange={(e) =>
                handleProfileChange('childAgeBracket', e.target.value)
              }
              className="block w-full rounded-lg border border-gray-300 dark:border-night-500 px-3.5 py-2.5 text-gray-900 dark:text-gray-100 text-sm bg-white dark:bg-night-800 transition-colors duration-150 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none"
            >
              {CHILD_AGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full">
            <label
              htmlFor="dadType"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
            >
              Dad Type
            </label>
            <select
              id="dadType"
              value={profileForm.dadType}
              onChange={(e) =>
                handleProfileChange('dadType', e.target.value)
              }
              className="block w-full rounded-lg border border-gray-300 dark:border-night-500 px-3.5 py-2.5 text-gray-900 dark:text-gray-100 text-sm bg-white dark:bg-night-800 transition-colors duration-150 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none"
            >
              <option value="">Select dad type</option>
              {DAD_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* Notification Settings */}
      <Card className="p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
          Notification Settings
        </h2>
        <div className="space-y-4">
          {/* Email Notifications Toggle */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                Email Notifications
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Receive email notifications for important activity.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settingsForm.emailNotifications}
              onClick={() => handleSettingsToggle('emailNotifications')}
              className={`
                relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer
                rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out
                focus:outline-none focus:ring-2 focus:ring-blue-200 focus:ring-offset-2
                ${settingsForm.emailNotifications ? 'bg-blue-600' : 'bg-gray-200'}
              `.trim()}
            >
              <span
                className={`
                  pointer-events-none inline-block h-5 w-5 transform rounded-full
                  bg-white shadow ring-0 transition duration-200 ease-in-out
                  ${settingsForm.emailNotifications ? 'translate-x-5' : 'translate-x-0'}
                `.trim()}
              />
            </button>
          </div>

          {/* Anonymous Posting Default Toggle */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                Anonymous Posting by Default
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                New posts will default to anonymous mode.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settingsForm.anonymousPostingDefault}
              onClick={() => handleSettingsToggle('anonymousPostingDefault')}
              className={`
                relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer
                rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out
                focus:outline-none focus:ring-2 focus:ring-blue-200 focus:ring-offset-2
                ${settingsForm.anonymousPostingDefault ? 'bg-blue-600' : 'bg-gray-200'}
              `.trim()}
            >
              <span
                className={`
                  pointer-events-none inline-block h-5 w-5 transform rounded-full
                  bg-white shadow ring-0 transition duration-200 ease-in-out
                  ${settingsForm.anonymousPostingDefault ? 'translate-x-5' : 'translate-x-0'}
                `.trim()}
              />
            </button>
          </div>
        </div>
      </Card>

      {/* Profile Visibility */}
      <Card className="p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
          Profile Visibility
        </h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                Public Profile
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {settingsForm.isProfilePublic
                  ? 'Other dads can view your full profile when they click your name.'
                  : 'Your profile is hidden. Others will only see your name and avatar.'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settingsForm.isProfilePublic}
              onClick={() => handleSettingsToggle('isProfilePublic')}
              className={`
                relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer
                rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out
                focus:outline-none focus:ring-2 focus:ring-blue-200 focus:ring-offset-2
                ${settingsForm.isProfilePublic ? 'bg-blue-600' : 'bg-gray-200'}
              `.trim()}
            >
              <span
                className={`
                  pointer-events-none inline-block h-5 w-5 transform rounded-full
                  bg-white shadow ring-0 transition duration-200 ease-in-out
                  ${settingsForm.isProfilePublic ? 'translate-x-5' : 'translate-x-0'}
                `.trim()}
              />
            </button>
          </div>
        </div>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end mb-8">
        <Button onClick={handleSave} loading={saving}>
          <FiSave size={16} className="mr-1.5" />
          Save Changes
        </Button>
      </div>

      {/* Danger Zone */}
      <Card className="p-6 border-red-200 dark:border-red-800/30">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 mt-0.5">
            <FiAlertTriangle size={20} className="text-red-500 dark:text-red-400" />
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-semibold text-red-700 dark:text-red-400">Danger Zone</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Permanently delete your account and all associated data. This
              action cannot be undone.
            </p>
            <Button
              variant="danger"
              size="sm"
              className="mt-4"
              onClick={() => setDeleteModalOpen(true)}
            >
              <FiTrash2 size={14} className="mr-1.5" />
              Delete Account
            </Button>
          </div>
        </div>
      </Card>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => {
          setDeleteModalOpen(false);
          setDeleteConfirmText('');
        }}
        title="Delete Account"
        size="sm"
      >
        <div className="space-y-4">
          <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 p-4">
            <p className="text-sm text-red-700 dark:text-red-400">
              This will permanently delete your account, posts, comments,
              bookmarks, and all related data. This action is irreversible.
            </p>
          </div>
          <div>
            <label
              htmlFor="delete-confirm"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
            >
              Type <span className="font-bold">DELETE</span> to confirm
            </label>
            <input
              id="delete-confirm"
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="DELETE"
              className="block w-full rounded-lg border border-gray-300 dark:border-night-500 px-3.5 py-2.5 text-gray-900 dark:text-gray-100 text-sm placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:border-red-500 focus:ring-2 focus:ring-red-200 focus:outline-none dark:bg-night-800"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setDeleteModalOpen(false);
                setDeleteConfirmText('');
              }}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={handleDeleteAccount}
              loading={deleting}
              disabled={deleteConfirmText !== 'DELETE'}
            >
              Delete My Account
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
