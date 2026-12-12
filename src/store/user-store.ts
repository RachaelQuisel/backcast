import { create } from 'zustand';
import { AUTH_STORAGE_KEY, authStorage, supabase } from '@/lib/supabase';
import { ensureSession } from '@/lib/auth';
import {
  ActivityLevel,
  DEFAULT_ACTIVITY_LEVEL,
} from '@/constants/exercises';

/**
 * A user's custom override for one exercise's target-at-targetAge.
 * `targetAge` and `activityLevel` are stamped at write time so a later change
 * to either doesn't silently re-anchor the commitment to a new horizon or
 * a new decline rate.
 */
export interface CustomTarget {
  value: number;
  targetAge: number;
  activityLevel: ActivityLevel;
}

// Dedupes concurrent initialize() calls (e.g. Strict Mode double-mount)
// so we don't create two anonymous users on first launch.
let initPromise: Promise<void> | null = null;

// Bumped when the account is deleted. An initialize() started under an older
// generation must not write its (now deleted) profile or logs into the store,
// even if its network responses arrive after the deletion.
let sessionGeneration = 0;

const DELETE_TIMEOUT_MS = 20_000;

/** Swallow network/unexpected errors on fire-and-forget Supabase calls */
function catchSync(label: string, promise: PromiseLike<{ error: { message: string } | null }>) {
  promise
    .then(({ error }) => {
      if (error) console.error(`${label}:`, error.message);
    })
    // Catch network errors, timeouts, etc.
    .then(undefined, (err: unknown) => {
      const message = err instanceof Error ? err.message : 'Unknown error';
      console.error(`${label} (exception):`, message);
    });
}

/**
 * Legacy `custom_targets` from before the targetAge fix were stored as plain
 * numbers — under the old code those were normalized to Attia's age-100 form.
 * New rows store `{value, targetAge, activityLevel}`.
 *
 * We stamp legacy entries as `targetAge: 100, activityLevel: current`. This
 * is the literal meaning of the legacy data (the number IS the age-100
 * value). If the user's current targetAge or activityLevel differs, the
 * dashboard's stale-target UX fires and prompts a re-set — no silent
 * re-anchoring of the commitment to a new horizon.
 */
function migrateCustomTargets(
  raw: unknown,
  activityLevel: ActivityLevel
): { customTargets: Record<string, CustomTarget>; migrated: boolean } {
  if (!raw || typeof raw !== 'object') {
    return { customTargets: {}, migrated: false };
  }
  const out: Record<string, CustomTarget> = {};
  let migrated = false;
  for (const [id, entry] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof entry === 'number') {
      out[id] = { value: entry, targetAge: 100, activityLevel };
      migrated = true;
    } else if (
      entry && typeof entry === 'object' &&
      typeof (entry as Partial<CustomTarget>).value === 'number' &&
      typeof (entry as Partial<CustomTarget>).targetAge === 'number'
    ) {
      const e = entry as Partial<CustomTarget>;
      // Add activityLevel stamp to entries stored before that field existed.
      if (e.activityLevel === 'active' || e.activityLevel === 'sedentary') {
        out[id] = { value: e.value!, targetAge: e.targetAge!, activityLevel: e.activityLevel };
      } else {
        out[id] = { value: e.value!, targetAge: e.targetAge!, activityLevel };
        migrated = true;
      }
    }
  }
  return { customTargets: out, migrated };
}

export interface WorkoutLog {
  id: string;
  exerciseId: string;
  value: number;
  loggedAt: string; // ISO date string
}

interface UserState {
  // Auth
  userId: string | null;
  isLoading: boolean;

  // Profile
  age: number | null;
  sex: 'male' | 'female' | null;
  weight: number | null; // lbs
  targetAge: number;
  activityLevel: ActivityLevel;
  hasOnboarded: boolean;

  // Selected goals (exercise IDs the user cares about)
  selectedGoals: string[];

  // Custom targets: exercise ID → user's chosen value at the stamped targetAge
  customTargets: Record<string, CustomTarget>;

  // Workout logs
  logs: WorkoutLog[];

  // Actions
  initialize: () => Promise<void>;
  setProfile: (profile: {
    age: number;
    sex: 'male' | 'female';
    weight: number;
    targetAge?: number;
    activityLevel?: ActivityLevel;
  }) => void;
  setActivityLevel: (level: ActivityLevel) => void;
  setSelectedGoals: (goals: string[]) => void;
  toggleGoal: (exerciseId: string) => void;
  setCustomTarget: (
    exerciseId: string,
    value: number,
    targetAge: number,
    activityLevel: ActivityLevel
  ) => void;
  addLog: (log: Omit<WorkoutLog, 'id'>) => void;
  completeOnboarding: () => void;
  /**
   * Permanently deletes the account on the server (profile and logs cascade),
   * signs out, clears local state and starts a fresh anonymous session.
   * Resolves with an error message instead of throwing, so the UI can show it.
   */
  deleteAccount: () => Promise<{ ok: true } | { ok: false; error: string }>;
}

export const useUserStore = create<UserState>((set, get) => ({
  userId: null,
  isLoading: true,

  age: null,
  sex: null,
  weight: null,
  targetAge: 80,
  activityLevel: DEFAULT_ACTIVITY_LEVEL,
  hasOnboarded: false,
  selectedGoals: [],
  customTargets: {},
  logs: [],

  initialize: async () => {
    if (get().userId && !get().isLoading) return;
    if (initPromise) return initPromise;

    const generation = sessionGeneration;
    const isCurrent = () => generation === sessionGeneration;

    let thisInit: Promise<void> | null = null;
    thisInit = (async () => {
      set({ isLoading: true });

      try {
        const userId = await ensureSession();
        if (!userId || !isCurrent()) return;

        set({ userId });

        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .maybeSingle();

        if (!isCurrent()) return;
        if (profile) {
          const targetAge = profile.target_age ?? 80;
          const activityLevel =
            (profile.activity_level as ActivityLevel) ?? DEFAULT_ACTIVITY_LEVEL;
          const { customTargets, migrated } = migrateCustomTargets(
            profile.custom_targets,
            activityLevel
          );
          set({
            age: profile.age,
            sex: profile.sex as 'male' | 'female' | null,
            weight: profile.weight,
            targetAge,
            activityLevel,
            selectedGoals: profile.selected_goals ?? [],
            customTargets,
            hasOnboarded: profile.has_onboarded ?? false,
          });

          if (migrated) {
            catchSync('Custom-target migration sync', supabase
              .from('profiles')
              .update({ custom_targets: customTargets })
              .eq('id', userId));
          }
        }

        const { data: logs } = await supabase
          .from('workout_logs')
          .select('*')
          .eq('user_id', userId)
          .order('logged_at', { ascending: false });

        if (!isCurrent()) return;
        if (logs) {
          set({
            logs: logs.map((l) => ({
              id: l.id,
              exerciseId: l.exercise_id,
              value: Number(l.value),
              loggedAt: l.logged_at,
            })),
          });
        }
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        console.error('Initialize failed:', message);
      } finally {
        // A superseded run must not end the loading state or clear the
        // promise of the run that replaced it.
        if (isCurrent()) set({ isLoading: false });
        // Allow retry after failure; success is guarded by the userId check above.
        if (initPromise === thisInit) initPromise = null;
      }
    })();
    initPromise = thisInit;

    return initPromise;
  },

  setProfile: (profile) => {
    const targetAge = profile.targetAge ?? 80;
    const activityLevel = profile.activityLevel ?? get().activityLevel;
    set({
      age: profile.age,
      sex: profile.sex,
      weight: profile.weight,
      targetAge,
      activityLevel,
    });

    const userId = get().userId;
    if (userId) {
      catchSync('Profile sync', supabase
        .from('profiles')
        .upsert({
          id: userId,
          age: profile.age,
          sex: profile.sex,
          weight: profile.weight,
          target_age: targetAge,
          activity_level: activityLevel,
        }));
    }
  },

  setActivityLevel: (level) => {
    set({ activityLevel: level });

    const userId = get().userId;
    if (userId) {
      catchSync('Activity level sync', supabase
        .from('profiles')
        .update({ activity_level: level })
        .eq('id', userId));
    }
  },

  setSelectedGoals: (goals) => {
    set({ selectedGoals: goals });

    const userId = get().userId;
    if (userId) {
      catchSync('Goals sync', supabase
        .from('profiles')
        .update({ selected_goals: goals })
        .eq('id', userId));
    }
  },

  toggleGoal: (exerciseId) => {
    const current = get().selectedGoals;
    const updated = current.includes(exerciseId)
      ? current.filter((id) => id !== exerciseId)
      : [...current, exerciseId];

    set({ selectedGoals: updated });

    const userId = get().userId;
    if (userId) {
      catchSync('Toggle goal sync', supabase
        .from('profiles')
        .update({ selected_goals: updated })
        .eq('id', userId));
    }
  },

  setCustomTarget: (exerciseId, value, targetAge, activityLevel) => {
    const updated = {
      ...get().customTargets,
      [exerciseId]: { value, targetAge, activityLevel },
    };
    set({ customTargets: updated });

    const userId = get().userId;
    if (userId) {
      catchSync('Custom target sync', supabase
        .from('profiles')
        .update({ custom_targets: updated })
        .eq('id', userId));
    }
  },

  addLog: (log) => {
    const localId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const newLog: WorkoutLog = { ...log, id: localId };

    set((state) => ({
      logs: [newLog, ...state.logs],
    }));

    const userId = get().userId;
    if (!userId) return;

    const rollback = () => {
      set((state) => ({
        logs: state.logs.filter((l) => l.id !== localId),
      }));
    };

    supabase
      .from('workout_logs')
      .insert({
        user_id: userId,
        exercise_id: log.exerciseId,
        value: log.value,
        logged_at: log.loggedAt,
      })
      .select('id')
      .single()
      .then(
        ({ data, error }) => {
          if (error) {
            console.error('Log sync:', error.message);
            rollback();
          } else if (data) {
            set((state) => ({
              logs: state.logs.map((l) =>
                l.id === localId ? { ...l, id: data.id } : l
              ),
            }));
          }
        },
        (err: unknown) => {
          const message = err instanceof Error ? err.message : 'Unknown error';
          console.error('Log sync (exception):', message);
          rollback();
        }
      );
  },

  completeOnboarding: () => {
    set({ hasOnboarded: true });

    const userId = get().userId;
    if (userId) {
      catchSync('Onboarding sync', supabase
        .from('profiles')
        .update({ has_onboarded: true })
        .eq('id', userId));
    }
  },

  deleteAccount: async () => {
    const deletedId = get().userId;
    if (!deletedId) {
      return { ok: false, error: 'No account is signed in on this device.' };
    }

    // A stalled request must not leave the screen on "Deleting…" forever.
    // Retrying after a timeout is safe: if the first request did delete the
    // account, the second deletes nothing and succeeds.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), DELETE_TIMEOUT_MS);
    try {
      const { error } = await supabase.rpc('delete_my_account').abortSignal(controller.signal);
      if (error) {
        console.error('Delete account:', error.message);
        return {
          ok: false,
          error: controller.signal.aborted
            ? 'Deleting took too long. Check your connection and try again.'
            : 'Your data could not be deleted. Please try again.',
        };
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      console.error('Delete account (exception):', message);
      return { ok: false, error: 'Your data could not be deleted. Check your connection and try again.' };
    } finally {
      clearTimeout(timer);
    }

    // The server account is gone. Drop the local session only: a global
    // sign-out would call the server for a user that no longer exists.
    // supabase-js keeps the stored session when its logout call fails with
    // anything other than 401/403/404 (a dropped connection, a 5xx), so clear
    // the stored session ourselves in that case.
    let signOutFailed = false;
    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) {
        signOutFailed = true;
        console.error('Sign out after delete:', error.message);
      }
    } catch (err: unknown) {
      signOutFailed = true;
      const message = err instanceof Error ? err.message : 'Unknown error';
      console.error('Sign out after delete (exception):', message);
    }
    if (signOutFailed) {
      try {
        await authStorage.removeItem(AUTH_STORAGE_KEY);
        await authStorage.removeItem(`${AUTH_STORAGE_KEY}-code-verifier`);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        console.error('Clear stored session (exception):', message);
      }
    }

    // Abandon any initialize() still loading the deleted account's data.
    sessionGeneration += 1;
    initPromise = null;
    set({
      userId: null,
      age: null,
      sex: null,
      weight: null,
      targetAge: 80,
      activityLevel: DEFAULT_ACTIVITY_LEVEL,
      hasOnboarded: false,
      selectedGoals: [],
      customTargets: {},
      logs: [],
    });

    // Start over the same way a first launch does.
    await get().initialize();

    // Never report success while the device is still tied to the deleted
    // account, or has no account at all (anonymous sign-in failed).
    if (!get().userId) {
      return {
        ok: false,
        error: 'Your data was deleted, but the app could not start a new account. Check your connection, then close and reopen the app.',
      };
    }
    if (get().userId === deletedId) {
      return {
        ok: false,
        error: 'Your data was deleted, but this device is still signed in to the old account. Close and reopen the app.',
      };
    }
    return { ok: true };
  },
}));
