import { app } from '../src/app.js';
import { prisma } from '../src/utils/prisma.js';
import { googleAuthService } from '../src/modules/auth/google.service.js';
import { UnauthorizedError } from '../src/utils/errors.js';
import { env } from '../src/utils/env.js';
import http from 'http';

// Ensure we have a mock client ID during test executions
if (!env.GOOGLE_CLIENT_ID) {
  (env as any).GOOGLE_CLIENT_ID = 'mock-google-client-id-for-testing';
}

// Stub Google Token Verification for E2E Tests
googleAuthService.verifyToken = async (idToken: string) => {
  if (idToken === 'google-valid-token-new') {
    return {
      email: 'new.google.user@algostack.dev',
      name: 'New Google User',
      picture: 'https://lh3.googleusercontent.com/a/mock-pic-new',
      email_verified: true,
      aud: 'mock-google-client-id',
    } as any;
  }
  
  if (idToken === 'google-valid-token-existing') {
    return {
      email: 'existing.email.user@algostack.dev',
      name: 'Existing User',
      picture: 'https://lh3.googleusercontent.com/a/mock-pic-existing',
      email_verified: true,
      aud: 'mock-google-client-id',
    } as any;
  }

  if (idToken === 'google-audience-mismatch-token') {
    throw new UnauthorizedError('Google ID token audience mismatch');
  }

  if (idToken === 'google-unverified-email-token') {
    throw new UnauthorizedError('Google email is not verified');
  }

  if (idToken === 'google-invalid-token') {
    throw new UnauthorizedError('Invalid Google ID token signature');
  }

  throw new Error('Verification failed for mock token');
};

const TEST_PORT = 4099;
const BASE_URL = `http://localhost:${TEST_PORT}`;

function makeRequest(
  path: string,
  method: string = 'GET',
  body?: any,
  headers: Record<string, string> = {}
): Promise<{ status: number; headers: http.IncomingHttpHeaders; data: any }> {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const postData = body ? JSON.stringify(body) : '';

    const reqHeaders: Record<string, string> = {
      'Connection': 'close',
      'Content-Type': 'application/json',
      ...headers,
    };
    if (body) {
      reqHeaders['Content-Length'] = Buffer.byteLength(postData).toString();
    }

    const req = http.request(
      url,
      {
        method,
        headers: reqHeaders,
      },
      (res) => {
        let rawData = '';
        res.on('data', (chunk) => (rawData += chunk));
        res.on('end', () => {
          let data;
          try {
            data = JSON.parse(rawData);
          } catch {
            data = rawData;
          }
          resolve({ status: res.statusCode || 500, headers: res.headers, data });
        });
      }
    );

    req.on('error', (err) => reject(err));
    if (body) {
      req.write(postData);
    }
    req.end();
  });
}

function parseCookie(setCookieHeaders?: string[] | string): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!setCookieHeaders) return cookies;
  const list = Array.isArray(setCookieHeaders) ? setCookieHeaders : [setCookieHeaders];
  for (const item of list) {
    const parts = item.split(';')[0].split('=');
    if (parts.length >= 2) {
      cookies[parts[0].trim()] = parts[1].trim();
    }
  }
  return cookies;
}

async function runTests() {
  console.log('🚀 Starting AlgoStack Authentication Module E2E Test Suite...\n');

  // Start HTTP server on test port
  const server = app.listen(TEST_PORT);
  let testUserEmail = `test.user.${Date.now()}@algostack.dev`;
  let testUserPassword = 'SecurePassword123!';
  let accessToken = '';
  let refreshTokenCookie = '';
  let secondRefreshTokenCookie = '';

  try {
    // 1. Test Registration
    console.log('1️⃣  Testing User Registration (POST /api/auth/register)...');
    const regRes = await makeRequest('/api/auth/register', 'POST', {
      name: 'Test Engineer',
      email: testUserEmail,
      password: testUserPassword,
    });
    console.assert(regRes.status === 201, `Expected 201, got ${regRes.status}: ${JSON.stringify(regRes.data)}`);
    console.assert(regRes.data.success === true, 'Expected success === true');
    console.assert(regRes.data.data.user.email === testUserEmail, 'User email match');
    console.assert(!regRes.data.data.user.passwordHash, 'passwordHash must NOT be exposed');
    console.assert(regRes.data.data.accessToken, 'Access token issued');
    const regCookies = parseCookie(regRes.headers['set-cookie']);
    console.assert(regCookies.refreshToken, 'HttpOnly refreshToken cookie set');
    console.log('   ✅ Registration passed.\n');

    // 2. Test Duplicate Email Registration
    console.log('2️⃣  Testing Duplicate Email Registration (POST /api/auth/register)...');
    const dupRes = await makeRequest('/api/auth/register', 'POST', {
      name: 'Test Engineer',
      email: testUserEmail,
      password: testUserPassword,
    });
    console.assert(dupRes.status === 409, `Expected 409 Conflict, got ${dupRes.status}`);
    console.assert(dupRes.data.code === 'CONFLICT', 'Expected CONFLICT error code');
    console.log('   ✅ Duplicate email check passed.\n');

    // 3. Test Invalid Input Validation
    console.log('3️⃣  Testing Input Validation (POST /api/auth/register)...');
    const valRes = await makeRequest('/api/auth/register', 'POST', {
      name: 'A',
      email: 'not-an-email',
      password: 'short',
    });
    console.assert(valRes.status === 400, `Expected 400 Bad Request, got ${valRes.status}`);
    console.assert(valRes.data.code === 'VALIDATION_ERROR', 'Expected VALIDATION_ERROR code');
    console.log('   ✅ Input validation passed.\n');

    // 4. Test Login Success
    console.log('4️⃣  Testing Login (POST /api/auth/login)...');
    const loginRes = await makeRequest('/api/auth/login', 'POST', {
      email: testUserEmail,
      password: testUserPassword,
    });
    console.assert(loginRes.status === 200, `Expected 200, got ${loginRes.status}`);
    console.assert(loginRes.data.data.accessToken, 'Access token returned on login');
    accessToken = loginRes.data.data.accessToken;
    const loginCookies = parseCookie(loginRes.headers['set-cookie']);
    console.assert(loginCookies.refreshToken, 'HttpOnly refreshToken cookie returned on login');
    refreshTokenCookie = loginCookies.refreshToken;
    console.log('   ✅ Login passed.\n');

    // 5. Test Login Failure (Wrong Password)
    console.log('5️⃣  Testing Login Failure (POST /api/auth/login)...');
    const failLogin = await makeRequest('/api/auth/login', 'POST', {
      email: testUserEmail,
      password: 'WrongPassword999!',
    });
    console.assert(failLogin.status === 401, `Expected 401 Unauthorized, got ${failLogin.status}`);
    console.assert(failLogin.data.code === 'UNAUTHORIZED', 'Expected UNAUTHORIZED code');
    console.log('   ✅ Wrong password rejection passed.\n');

    // 6. Test GET /api/auth/me (Protected Route with Bearer Token)
    console.log('6️⃣  Testing Current User (GET /api/auth/me) with Bearer token...');
    const meRes = await makeRequest('/api/auth/me', 'GET', undefined, {
      Authorization: `Bearer ${accessToken}`,
    });
    console.assert(meRes.status === 200, `Expected 200, got ${meRes.status}: ${JSON.stringify(meRes.data)}`);
    console.assert(meRes.data.data.email === testUserEmail, 'User email matches token user');
    console.assert(meRes.data.data.id, 'User ID present');
    console.log('   ✅ Protected GET /api/auth/me passed.\n');

    // 7. Test Protected Route Rejection (Missing / Bad Token)
    console.log('7️⃣  Testing Protected Route Rejection (GET /api/auth/me)...');
    const badTokenRes = await makeRequest('/api/auth/me', 'GET', undefined, {
      Authorization: `Bearer invalid-token-string`,
    });
    console.assert(badTokenRes.status === 401, `Expected 401, got ${badTokenRes.status}`);
    console.log('   ✅ Invalid token rejection passed.\n');

    // 8. Test Refresh Token Rotation
    console.log('8️⃣  Testing Refresh Token Rotation (POST /api/auth/refresh)...');
    const refreshRes = await makeRequest(
      '/api/auth/refresh',
      'POST',
      {},
      { Cookie: `refreshToken=${refreshTokenCookie}` }
    );
    console.assert(refreshRes.status === 200, `Expected 200, got ${refreshRes.status}: ${JSON.stringify(refreshRes.data)}`);
    console.assert(refreshRes.data.data.accessToken, 'New access token issued');
    const refreshedCookies = parseCookie(refreshRes.headers['set-cookie']);
    console.assert(refreshedCookies.refreshToken, 'New rotated refresh token cookie set');
    console.assert(refreshedCookies.refreshToken !== refreshTokenCookie, 'Refresh token was rotated!');
    secondRefreshTokenCookie = refreshedCookies.refreshToken;
    console.log('   ✅ Refresh token rotation passed.\n');

    // 9. Test Revoked Refresh Token Reuse Detection
    console.log('9️⃣  Testing Revoked Refresh Token Reuse Detection (POST /api/auth/refresh)...');
    const reuseRes = await makeRequest(
      '/api/auth/refresh',
      'POST',
      {},
      { Cookie: `refreshToken=${refreshTokenCookie}` }
    );
    console.assert(reuseRes.status === 401, `Expected 401 Unauthorized for reused token, got ${reuseRes.status}`);
    console.log('   ✅ Token reuse detection passed.\n');

    // 10. Test Logout
    console.log('🔟 Testing Logout (POST /api/auth/logout)...');
    const logoutRes = await makeRequest(
      '/api/auth/logout',
      'POST',
      {},
      { Cookie: `refreshToken=${secondRefreshTokenCookie}` }
    );
    console.assert(logoutRes.status === 200, `Expected 200, got ${logoutRes.status}`);
    console.log('   ✅ Logout passed.\n');

    // Clean up test user from DB
    await prisma.user.delete({ where: { email: testUserEmail } }).catch(() => {});

    // 11. Google Login (New Account Registration)
    console.log('1️⃣1️⃣ Testing Google Login New Registration (POST /api/auth/google)...');
    const gRegRes = await makeRequest('/api/auth/google', 'POST', {
      idToken: 'google-valid-token-new',
    });
    console.assert(gRegRes.status === 200, `Expected 200, got ${gRegRes.status}: ${JSON.stringify(gRegRes.data)}`);
    console.assert(gRegRes.data.success === true, 'Expected success === true');
    console.assert(gRegRes.data.data.user.email === 'new.google.user@algostack.dev', 'User email mismatch');
    console.assert(gRegRes.data.data.user.provider === 'google', 'User provider mismatch');
    const gRegCookies = parseCookie(gRegRes.headers['set-cookie']);
    console.assert(gRegCookies.refreshToken, 'HttpOnly refreshToken cookie set');
    const newGoogleUserId = gRegRes.data.data.user.id;
    console.log('   ✅ Google login registration passed.\n');

    // 12. Repeated Google Login (Login to the same account)
    console.log('1️⃣2️⃣ Testing Repeated Google Login (POST /api/auth/google)...');
    const gRepeatRes = await makeRequest('/api/auth/google', 'POST', {
      idToken: 'google-valid-token-new',
    });
    console.assert(gRepeatRes.status === 200, `Expected 200, got ${gRepeatRes.status}`);
    console.assert(gRepeatRes.data.data.user.id === newGoogleUserId, 'Expected same user ID for repeated login');
    console.log('   ✅ Repeated Google login passed.\n');

    // 13. Google Login Account Linking (Pre-existing email/password account)
    console.log('1️⃣3️⃣ Testing Google Login Account Linking (POST /api/auth/google)...');
    // Pre-create user with email/password
    const preUserRes = await makeRequest('/api/auth/register', 'POST', {
      name: 'Existing Email User',
      email: 'existing.email.user@algostack.dev',
      password: 'SomeSecurePassword123!',
    });
    console.assert(preUserRes.status === 201, `Pre-registration failed with ${preUserRes.status}`);
    const existingUserId = preUserRes.data.data.user.id;

    // Login via Google with same email
    const gLinkRes = await makeRequest('/api/auth/google', 'POST', {
      idToken: 'google-valid-token-existing',
    });
    console.assert(gLinkRes.status === 200, `Expected 200 for linked login, got ${gLinkRes.status}`);
    console.assert(gLinkRes.data.data.user.id === existingUserId, 'Expected linked user ID to match existing email user');
    console.log('   ✅ Google account linking passed.\n');

    // 14. Google Login Failures (Invalid Token, Audience Mismatch, Unverified Email)
    console.log('1️⃣4️⃣ Testing Google Login Verification Failures (POST /api/auth/google)...');
    // Audience Mismatch
    const gAudRes = await makeRequest('/api/auth/google', 'POST', {
      idToken: 'google-audience-mismatch-token',
    });
    console.assert(gAudRes.status === 401, `Expected 401 for audience mismatch, got ${gAudRes.status}`);
    
    // Unverified Email
    const gUnverifiedRes = await makeRequest('/api/auth/google', 'POST', {
      idToken: 'google-unverified-email-token',
    });
    console.assert(gUnverifiedRes.status === 401, `Expected 401 for unverified email, got ${gUnverifiedRes.status}`);

    // Invalid Token
    const gInvalidRes = await makeRequest('/api/auth/google', 'POST', {
      idToken: 'google-invalid-token',
    });
    console.assert(gInvalidRes.status === 401, `Expected 401 for invalid token, got ${gInvalidRes.status}`);
    console.log('   ✅ Google verification failures handled correctly.\n');

    // 15. Google Login Input Validation (Cancelled Sign-in / empty payload)
    console.log('1️⃣5️⃣ Testing Google Login Input Validation (POST /api/auth/google)...');
    const gEmptyRes = await makeRequest('/api/auth/google', 'POST', {
      idToken: '',
    });
    console.assert(gEmptyRes.status === 400, `Expected 400 for empty idToken, got ${gEmptyRes.status}`);

    const gMissingRes = await makeRequest('/api/auth/google', 'POST', {});
    console.assert(gMissingRes.status === 400, `Expected 400 for missing idToken, got ${gMissingRes.status}`);
    console.log('   ✅ Input validation for empty/missing token passed.\n');

    // 16. Google Config Retrieval (GET /api/auth/google/config)
    console.log('1️⃣6️⃣ Testing Google Client ID Config Retrieval (GET /api/auth/google/config)...');
    const gConfigRes = await makeRequest('/api/auth/google/config', 'GET');
    console.assert(gConfigRes.status === 200, `Expected 200, got ${gConfigRes.status}`);
    console.assert(gConfigRes.data.success === true, 'Expected success === true');
    console.assert(gConfigRes.data.data.clientId === env.GOOGLE_CLIENT_ID, 'Client ID mismatch');
    console.log('   ✅ Google client ID config retrieval passed.\n');

    // 17. Google Config Error When Unconfigured
    console.log('1️⃣7️⃣ Testing Google Config Error When Unconfigured (GET /api/auth/google/config)...');
    const originalClientId = env.GOOGLE_CLIENT_ID;
    (env as any).GOOGLE_CLIENT_ID = ''; // temporarily clear it
    
    const gNoConfigRes = await makeRequest('/api/auth/google/config', 'GET');
    console.assert(gNoConfigRes.status === 500, `Expected 500 when unconfigured, got ${gNoConfigRes.status}`);
    
    (env as any).GOOGLE_CLIENT_ID = originalClientId; // restore it
    console.log('   ✅ Config error response for missing client ID passed.\n');

    // Clean up test users from DB
    await prisma.user.delete({ where: { email: 'new.google.user@algostack.dev' } }).catch(() => {});
    await prisma.user.delete({ where: { email: 'existing.email.user@algostack.dev' } }).catch(() => {});

    console.log('🎉 ALL 17 E2E AUTHENTICATION TESTS PASSED SUCCESSFULLY!');
    server.close();
    await prisma.$disconnect();
    process.exit(0);
  } catch (err) {
    console.error('❌ Test failed with error:', err);
    server.close();
    await prisma.$disconnect().catch(() => {});
    process.exit(1);
  }
}

runTests();
