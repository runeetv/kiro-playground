import { of } from 'rxjs';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  const routerSpy = { navigate: jest.fn() };

  function makeHttpSpy(response: unknown) {
    return {
      post: jest.fn().mockReturnValue(of(response)),
      get: jest.fn(),
      put: jest.fn(),
      delete: jest.fn()
    } as any;
  }

  beforeEach(() => {
    localStorage.clear();
    routerSpy.navigate.mockClear();
  });

  it('stores JWT in localStorage after login', (done) => {
    const http = makeHttpSpy({ token: 'test-jwt-token', expiresAt: new Date().toISOString() });
    service = new AuthService(http, routerSpy as any);
    service.login('user', 'password').subscribe(() => {
      expect(localStorage.getItem('auth_token')).toBe('test-jwt-token');
      done();
    });
  });

  it('clears localStorage and navigates to /login on logout', () => {
    const http = makeHttpSpy({});
    service = new AuthService(http, routerSpy as any);
    localStorage.setItem('auth_token', 'some-token');
    service.logout();
    expect(localStorage.getItem('auth_token')).toBeNull();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('isLoggedIn returns true when token exists', () => {
    const http = makeHttpSpy({});
    service = new AuthService(http, routerSpy as any);
    localStorage.setItem('auth_token', 'some-token');
    expect(service.isLoggedIn()).toBe(true);
  });

  it('isLoggedIn returns false when no token', () => {
    const http = makeHttpSpy({});
    service = new AuthService(http, routerSpy as any);
    expect(service.isLoggedIn()).toBe(false);
  });

  it('getToken returns stored token', () => {
    const http = makeHttpSpy({});
    service = new AuthService(http, routerSpy as any);
    localStorage.setItem('auth_token', 'my-token');
    expect(service.getToken()).toBe('my-token');
  });
});
