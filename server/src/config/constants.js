module.exports = {
  ROLES: { STUDENT: 'student', ADMIN: 'admin' },
  RIDE_STATUS: {
    OPEN: 'open',
    FULL: 'full',
    CLOSED: 'closed',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
  },
  REQUEST_STATUS: {
    PENDING: 'pending',
    ACCEPTED: 'accepted',
    REJECTED: 'rejected',
    WITHDRAWN: 'withdrawn',
  },
  RIDE_PREFERENCE: {
    ANY: 'any',
    WOMEN_ONLY: 'women_only',
    MEN_ONLY: 'men_only',
  },
  RIDE_COMPLETION_BUFFER_HOURS: 3,
};
