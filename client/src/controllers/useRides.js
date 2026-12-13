import { useState, useEffect, useCallback } from 'react';
import {
  getAvailableRides,
  getRideById,
  createRide,
  requestToJoin,
  acceptParticipant,
  declineParticipant,
  withdrawRequest,
  getMyRides,
} from '../services/rideService';

export function useRides(initialFilters = {}) {
  const [rides, setRides] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchRides = useCallback(async (filters = {}) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAvailableRides(filters);
      setRides(data.rides || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getAvailableRides(initialFilters)
      .then((data) => {
        if (!active) return;
        setRides(data.rides || []);
        setTotal(data.total || 0);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const joinRide = async (rideId) => requestToJoin(rideId);

  return { rides, total, loading, error, search: fetchRides, joinRide };
}

export function useRideDetail(rideId) {
  const [ride, setRide] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchDetail = useCallback(async () => {
    if (!rideId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getRideById(rideId);
      setRide(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [rideId]);

  useEffect(() => {
    if (!rideId) return undefined;
    let active = true;
    getRideById(rideId)
      .then((data) => {
        if (active) setRide(data);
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
  }, [rideId]);

  const accept = async (requestId) => {
    setActionLoading(true);
    setError(null);
    try {
      await acceptParticipant(requestId);
      await fetchDetail();
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const decline = async (requestId) => {
    setActionLoading(true);
    setError(null);
    try {
      await declineParticipant(requestId);
      await fetchDetail();
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const requestSeat = async () => {
    setActionLoading(true);
    setError(null);
    try {
      await requestToJoin(rideId);
      await fetchDetail();
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const withdraw = async (requestId) => {
    setActionLoading(true);
    setError(null);
    try {
      await withdrawRequest(requestId);
      await fetchDetail();
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  return {
    ride,
    loading,
    error,
    actionLoading,
    accept,
    decline,
    requestSeat,
    withdraw,
    refresh: fetchDetail,
  };
}

export function useCreateRide() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const postRide = async (data) => {
    setLoading(true);
    setError(null);
    setSuccess(false);
    try {
      const result = await createRide(data);
      setSuccess(true);
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { postRide, loading, error, success };
}

export function useMyRides(userId) {
  const [data, setData] = useState({ offered: [], requests: [], history: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getMyRides(userId);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    let active = true;
    getMyRides(userId)
      .then((res) => {
        if (active) setData(res);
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
  }, [userId]);

  return { ...data, loading, error, reload };
}
