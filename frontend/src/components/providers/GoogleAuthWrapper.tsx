'use client';

import React, { createContext, useContext } from 'react';
import { GoogleOAuthProvider } from '@react-oauth/google';

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';
const isRealClientId =
  !!GOOGLE_CLIENT_ID &&
  GOOGLE_CLIENT_ID !== 'your-google-client-id-here.apps.googleusercontent.com';

const GoogleConfigContext = createContext<boolean>(false);

/** Returns true when a real Google Client ID is configured */
export function useGoogleEnabled(): boolean {
  return useContext(GoogleConfigContext);
}

export default function GoogleAuthWrapper({ children }: { children: React.ReactNode }) {
  return (
    <GoogleConfigContext.Provider value={isRealClientId}>
      <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID || 'placeholder'}>
        {children}
      </GoogleOAuthProvider>
    </GoogleConfigContext.Provider>
  );
}
