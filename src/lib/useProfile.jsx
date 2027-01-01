import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getProfile, saveProfile } from "./accountApi";

// The signed-in user's profile (preferences, and when they first opened the
// app). If it can't be loaded — offline, say — the app carries on with
// defaults: nothing may block the calculator at the bench.
const PROFILE_TIMEOUT_MS = 3000;

const ProfileContext = createContext({ profile: null, loaded: false, failed: false, save: async () => {}, keepLocally: () => {} });

export function ProfileProvider({ children }) {
  const [state, setState] = useState({ profile: null, loaded: false, failed: false });

  useEffect(() => {
    let cancelled = false;
    // Give up after a few seconds on a slow connection rather than hold the
    // app back; the calculator then opens at its plain defaults.
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), PROFILE_TIMEOUT_MS));
    Promise.race([getProfile(), timeout])
      .then((profile) => { if (!cancelled) setState({ profile, loaded: true, failed: false }); })
      .catch(() => { if (!cancelled) setState({ profile: null, loaded: true, failed: true }); });
    return () => { cancelled = true; };
  }, []);

  const save = useCallback(async (changes) => {
    const profile = await saveProfile(changes);
    setState({ profile, loaded: true, failed: false });
    return profile;
  }, []);

  // When saving fails (offline at the bench), keep the change for this visit only.
  const keepLocally = useCallback((changes) => {
    setState((prev) => ({ ...prev, profile: { ...prev.profile, ...changes } }));
  }, []);

  return <ProfileContext.Provider value={{ ...state, save, keepLocally }}>{children}</ProfileContext.Provider>;
}

export function useProfile() {
  return useContext(ProfileContext);
}

// True once the profile has loaded and the account has never opened the app
// before (onboarded_at; until 2027-01-01 it meant the first-run questions).
export function isFirstVisit({ loaded, failed, profile }) {
  return loaded && !failed && !profile?.onboarded_at;
}

// Call with a logged batch's bottle: the first one becomes the usual bottle,
// unless one is saved. A profile that failed to load may hold one, so it is left alone.
export function useUsualBottle() {
  const { loaded, failed, profile, save } = useProfile();
  return (size, unit) => {
    if (loaded && !failed && !profile?.default_bottle) save({ default_bottle: Number(size), default_unit: unit }).catch(() => {});
  };
}
