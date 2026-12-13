import { useState, useEffect, useCallback } from 'react';
import { getMyProfile, updateProfile } from '../services/userService';

export function useProfile(onSyncUser) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getMyProfile();
      setProfile(data);
      if (onSyncUser) onSyncUser(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [onSyncUser]);

  useEffect(() => {
    let active = true;
    getMyProfile()
      .then((data) => {
        if (!active) return;
        setProfile(data);
        if (onSyncUser) onSyncUser(data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [onSyncUser]);

  const saveProfile = async (updates) => {
    setSaving(true);
    setError(null);
    try {
      const updated = await updateProfile(updates);
      setProfile(updated);
      if (onSyncUser) onSyncUser(updated);
      return updated;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setSaving(false);
    }
  };

  return { profile, loading, error, saving, saveProfile, reload };
}
