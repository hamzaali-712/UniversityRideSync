const authService = require('../../src/modules/auth/auth.service');
const ApiError = require('../../src/utils/ApiError');

describe('Auth Service — University Domain Gate', () => {
  it('accepts valid university email domains', () => {
    expect(() => authService.assertUniversityEmail('student@uet.edu.pk')).not.toThrow();
    expect(() => authService.assertUniversityEmail('alex@mit.edu')).not.toThrow();
  });

  it('rejects consumer email domains', () => {
    expect(() => authService.assertUniversityEmail('user@gmail.com')).toThrow(ApiError);
    expect(() => authService.assertUniversityEmail('user@yahoo.com')).toThrow(ApiError);
  });

  it('prevents suffix spoofing on domain rules', () => {
    expect(() => authService.assertUniversityEmail('evil@notuet.edu.pk.com')).toThrow(ApiError);
  });
});
