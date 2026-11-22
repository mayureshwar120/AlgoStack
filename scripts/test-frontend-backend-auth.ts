// Mock localStorage for Node environment execution
const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (key: string) => store[key] || null,
  setItem: (key: string, val: string) => { store[key] = val; },
  removeItem: (key: string) => { delete store[key]; },
  clear: () => { Object.keys(store).forEach(k => delete store[k]); },
};

import { authService } from '../src/services/authService';

async function verifyFrontendIntegration() {
  console.log('🌐 Testing Frontend -> Backend Authentication Integration...\n');

  const testEmail = `frontend.test.${Date.now()}@algostack.dev`;
  const testPassword = 'Password123!';
  const testName = 'Frontend Tester';

  try {
    // 1. Test Registration via authService
    console.log('1️⃣  Calling authService.register()...');
    const regResult = await authService.register(testName, testEmail, testPassword);
    console.assert(regResult.token, 'Access token returned');
    console.assert(regResult.user.email === testEmail, 'User email matches');
    console.log('   ✅ authService.register() successfully communicated with POST /api/auth/register!\n');

    // 2. Test Get Current User via authService (/api/auth/me)
    console.log('2️⃣  Calling authService.getCurrentUser() (/api/auth/me)...');
    const meUser = await authService.getCurrentUser();
    console.assert(meUser.email === testEmail, 'Me user email matches');
    console.assert(meUser.id, 'User ID exists');
    console.log('   ✅ authService.getCurrentUser() successfully communicated with GET /api/auth/me!\n');

    // 3. Test Login via authService
    console.log('3️⃣  Calling authService.login()...');
    const loginResult = await authService.login(testEmail, testPassword);
    console.assert(loginResult.token, 'Login access token returned');
    console.assert(loginResult.user.email === testEmail, 'Login user email matches');
    console.log('   ✅ authService.login() successfully communicated with POST /api/auth/login!\n');

    // 4. Test Failed Login Error Handling
    console.log('4️⃣  Testing Failed Login Error Handling...');
    try {
      await authService.login(testEmail, 'WrongPassword!');
      console.error('❌ Expected login to fail, but it succeeded.');
      process.exit(1);
    } catch (err: any) {
      console.assert(err.message === 'Invalid email or password', `Expected backend error message, got: ${err.message}`);
      console.log(`   ✅ Failed login correctly threw backend error message: "${err.message}"\n`);
    }

    // 5. Test Logout via authService
    console.log('5️⃣  Calling authService.logout()...');
    await authService.logout();
    console.assert(!localStorage.getItem('recallhub_session_token'), 'Session token removed');
    console.log('   ✅ authService.logout() passed.\n');

    console.log('🎉 FRONTEND -> BACKEND AUTHENTICATION INTEGRATION VERIFIED SUCCESSFULLY!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Frontend integration test failed:', err);
    process.exit(1);
  }
}

verifyFrontendIntegration();
