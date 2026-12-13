import { apiRequest } from './api';

export function mapRide(r) {
  if (!r) return null;
  const driverRaw = r.driver && typeof r.driver === 'object' ? r.driver : null;
  return {
    id: r._id || r.id,
    title: `${r.origin} → ${r.destination}`,
    driver: {
      id: driverRaw?._id || driverRaw?.id || (typeof r.driver === 'string' ? r.driver : null),
      name: driverRaw?.name || 'Student Driver',
      university: driverRaw?.university || 'Verified Campus',
      department: driverRaw?.department || '',
      rating: driverRaw?.averageRating || 0,
      totalRatings: driverRaw?.totalRatings || 0,
      profilePhoto: driverRaw?.profilePhoto || null,
      isVerified: true,
    },
    origin: r.origin,
    destination: r.destination,
    departureTime: r.departureTime,
    seatsAvailable: r.availableSeats ?? r.seatsAvailable ?? 0,
    totalSeats: r.totalSeats ?? 1,
    costShare: r.costShare ?? 0,
    ridePreference: r.ridePreference || 'any',
    status: r.status || 'open',
    notes: r.notes || '',
    vehicleDescription: r.vehicleDescription || '',
    myRequest: r.myRequest || null,
    participants: (r.participants || []).map(mapParticipant),
  };
}

export function mapParticipant(req) {
  const rider = req.riderId && typeof req.riderId === 'object' ? req.riderId : null;
  return {
    id: req._id,
    status: req.status,
    requestedAt: req.requestedAt,
    user: {
      id: rider?._id || rider?.id || req.riderId,
      name: rider?.name || 'Student',
      university: rider?.university || '',
      department: rider?.department || '',
      rating: rider?.averageRating || 0,
      totalRatings: rider?.totalRatings || 0,
      profilePhoto: rider?.profilePhoto || null,
    },
  };
}

export async function getAvailableRides(filters = {}) {
  const params = new URLSearchParams();
  if (filters.destination?.trim()) params.append('destination', filters.destination.trim());
  if (filters.origin?.trim()) params.append('origin', filters.origin.trim());
  if (filters.date) params.append('date', filters.date);
  if (filters.timeOfDay) params.append('timeOfDay', filters.timeOfDay);
  if (filters.minSeats) params.append('minSeats', String(filters.minSeats));
  if (filters.maxCostShare !== undefined && filters.maxCostShare !== '') {
    params.append('maxCostShare', String(filters.maxCostShare));
  }
  if (filters.ridePreference && filters.ridePreference !== 'any') {
    params.append('ridePreference', filters.ridePreference);
  }
  if (filters.sort) params.append('sort', filters.sort);
  params.append('page', String(filters.page || 1));
  params.append('limit', String(filters.limit || 24));

  const data = await apiRequest(`/rides?${params.toString()}`);
  const payload = data.data || {};
  return {
    rides: (payload.rides || []).map(mapRide),
    total: payload.total || 0,
    page: payload.page || 1,
    totalPages: payload.totalPages || 1,
  };
}

export async function getRideById(id) {
  const data = await apiRequest(`/rides/${id}`);
  const ride = mapRide(data.data);

  let pendingRequests = [];
  let acceptedParticipants = ride.participants || [];

  try {
    const reqRes = await apiRequest(`/rides/${id}/requests?limit=50`);
    const allReqs = (reqRes.data?.requests || []).map(mapParticipant);
    acceptedParticipants = allReqs.filter((r) => r.status === 'accepted');
    pendingRequests = allReqs.filter((r) => r.status === 'pending');
  } catch {
    // Non-drivers receive 403 here; `ride.participants` & `ride.myRequest` are already populated for accepted riders.
  }

  return {
    ...ride,
    participants: acceptedParticipants,
    pendingRequests,
  };
}

export async function createRide(rideData) {
  const payload = {
    origin: rideData.origin,
    destination: rideData.destination,
    departureTime: new Date(rideData.departureTime).toISOString(),
    totalSeats: Number(rideData.totalSeats || rideData.seatsAvailable),
    costShare: Number(rideData.costShare || 0),
    ridePreference: rideData.ridePreference || 'any',
    vehicleDescription: rideData.vehicleDescription || undefined,
    notes: rideData.notes || undefined,
  };
  const data = await apiRequest('/rides', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return mapRide(data.data);
}

export async function requestToJoin(rideId) {
  return apiRequest(`/rides/${rideId}/requests`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function acceptParticipant(requestId) {
  return apiRequest(`/requests/${requestId}`, {
    method: 'PATCH',
    body: JSON.stringify({ action: 'accept' }),
  });
}

export async function declineParticipant(requestId) {
  return apiRequest(`/requests/${requestId}`, {
    method: 'PATCH',
    body: JSON.stringify({ action: 'reject' }),
  });
}

export async function withdrawRequest(requestId) {
  return apiRequest(`/requests/${requestId}/withdraw`, {
    method: 'PATCH',
  });
}

export async function getMyRides(userId) {
  const [myRes, reqRes, historyRes] = await Promise.all([
    apiRequest('/rides/my'),
    apiRequest('/requests/mine?limit=50').catch(() => ({ data: { requests: [] } })),
    userId
      ? apiRequest(`/users/${userId}/ride-history?limit=50`).catch(() => ({ data: { rides: [] } }))
      : Promise.resolve({ data: { rides: [] } }),
  ]);

  const offered = (myRes.data || []).map(mapRide);
  const requests = (reqRes.data?.requests || []).map((req) => ({
    id: req._id,
    status: req.status,
    requestedAt: req.requestedAt,
    ride: req.rideId ? mapRide(req.rideId) : null,
  }));

  const history = (historyRes.data?.rides || []).map((r) => ({
    ...mapRide(r),
    mySubmittedRatings: r.mySubmittedRatings || [],
  }));

  return { offered, requests, history };
}

export async function cancelRide(rideId) {
  return apiRequest(`/rides/${rideId}/cancel`, { method: 'PATCH' });
}

export async function completeRide(rideId) {
  return apiRequest(`/rides/${rideId}/complete`, { method: 'PATCH' });
}

export async function submitRating(rideId, rateeId, score, comment) {
  return apiRequest(`/rides/${rideId}/ratings`, {
    method: 'POST',
    body: JSON.stringify({ rateeId, score, comment: comment || undefined }),
  });
}
