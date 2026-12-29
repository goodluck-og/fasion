import { create } from 'zustand';

// Base reference body used to compute scale ratios for the 3D avatar.
// These are the measurements the base .glb mesh was modeled at (in cm).
export const BASE_BODY = {
  height: 170,
  chest: 90,
  waist: 80,
  hip: 95,
  shoulder: 42,
  bust: 90, // used only for female profiles, adds a bust band on top of chest
};

const emptyProfile = () => ({
  id: null,
  name: 'New profile',
  // EDIT HERE: change defaults to match the base reference body measurements
  height: 170,
  chest: 90,
  waist: 80,
  hip: 95,
  shoulder: 42,
  bust: 90, // 'female' profiles only — ignored for 'male'
  gender: 'male', // 'male' | 'female'  — drives avatar shape + model path
  modelVariant: 'base', // which .glb variant to use for this gender — see MODEL_PATH in Avatar3D.jsx
});

let profileSaveTimer;

function normalizeProfile(profile) {
  return { ...emptyProfile(), ...profile, id: profile.id || profile._id };
}

async function request(url, options) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || 'Something went wrong.');
  return payload;
}

export const useFitStore = create((set, get) => ({
  profiles: [{ ...emptyProfile(), id: 'profile-1', name: 'Me' }],
  activeProfileId: 'profile-1',
  userEmail: null,
  isAdmin: false,
  isHydrated: false,
  isSaving: false,
  error: null,

  garment: {
    name: '',
    type: 'regular_shirt',
    chest: '',
    waist: '',
    hip: '',
    length: '',
  },

  setActiveProfile: (id) => set({ activeProfileId: id }),

  updateProfile: (id, updates) => {
    set((state) => ({
      profiles: state.profiles.map((p) => (p.id === id ? { ...p, ...updates } : p)),
    })),
    clearTimeout(profileSaveTimer);
    profileSaveTimer = setTimeout(async () => {
      if (!get().userEmail || id.startsWith('profile-')) return;
      const profile = get().profiles.find((item) => item.id === id);
      if (!profile) return;
      try {
        set({ isSaving: true, error: null });
        const { profile: savedProfile } = await request(`/api/profiles/${id}`, {
          method: 'PUT',
          body: JSON.stringify(profile),
        });
        set((state) => ({
          profiles: state.profiles.map((item) => (item.id === id ? normalizeProfile(savedProfile) : item)),
          isSaving: false,
        }));
      } catch (error) {
        set({ error: error.message, isSaving: false });
      }
    }, 450);
  },

  addProfile: async () => {
    if (!get().userEmail || get().profiles.length >= 3) return;
    try {
      set({ isSaving: true, error: null });
      const { profile } = await request('/api/profiles', {
        method: 'POST',
        body: JSON.stringify({ ...emptyProfile(), name: `Profile ${get().profiles.length + 1}` }),
      });
      const savedProfile = normalizeProfile(profile);
      set((state) => ({
        profiles: [...state.profiles, savedProfile],
        activeProfileId: savedProfile.id,
        isSaving: false,
      }));
    } catch (error) {
      set({ error: error.message, isSaving: false });
    }
  },

  removeProfile: async (id) => {
    if (!get().userEmail || get().profiles.length <= 1) return;
    try {
      await request(`/api/profiles/${id}`, { method: 'DELETE' });
      set((state) => {
        const profiles = state.profiles.filter((profile) => profile.id !== id);
        return { profiles, activeProfileId: state.activeProfileId === id ? profiles[0]?.id ?? null : state.activeProfileId };
      });
    } catch (error) {
      set({ error: error.message });
    }
  },

  hydrateProfiles: async () => {
    try {
      const payload = await request('/api/profiles');
      const profiles = payload.profiles.map(normalizeProfile);
      set({
        userEmail: payload.email,
        isAdmin: Boolean(payload.isAdmin),
        profiles: profiles.length ? profiles : [{ ...emptyProfile(), id: 'profile-1', name: 'Me' }],
        activeProfileId: profiles[0]?.id || 'profile-1',
        isHydrated: true,
      });
    } catch {
      set({ isHydrated: true });
    }
  },

  signUp: async (email, password, profile) => {
    const payload = await request('/api/auth/signup', { method: 'POST', body: JSON.stringify({ email, password, profile }) });
    const profiles = payload.profiles.map(normalizeProfile);
    set({ userEmail: payload.email, isAdmin: Boolean(payload.isAdmin), profiles, activeProfileId: profiles[0]?.id || null, isHydrated: true, error: null });
  },

  login: async (email, password) => {
    const payload = await request('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    const profiles = payload.profiles.map(normalizeProfile);
    set({ userEmail: payload.email, isAdmin: Boolean(payload.isAdmin), profiles: profiles.length ? profiles : [{ ...emptyProfile(), id: 'profile-1', name: 'Me' }], activeProfileId: profiles[0]?.id || 'profile-1', isHydrated: true, error: null });
  },

  logout: async () => {
    await request('/api/auth/logout', { method: 'POST' });
    set({ userEmail: null, isAdmin: false, profiles: [{ ...emptyProfile(), id: 'profile-1', name: 'Me' }], activeProfileId: 'profile-1' });
  },

  setGarment: (updates) => set((state) => ({ garment: { ...state.garment, ...updates } })),

  getActiveProfile: () => get().profiles.find((p) => p.id === get().activeProfileId),
}));
