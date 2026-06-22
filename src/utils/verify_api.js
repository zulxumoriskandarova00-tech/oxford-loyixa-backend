const http = require('http');

const makeRequest = (options, postData = null) => {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: data ? JSON.parse(data) : null
          });
        } catch (e) {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: data
          });
        }
      });
    });

    req.on('error', (e) => reject(e));

    if (postData) {
      req.write(JSON.stringify(postData));
    }
    req.end();
  });
};

const runTests = async () => {
  console.log('Starting API verification tests...');
  console.log('--------------------------------------------------');

  let adminToken = '';
  let studentUsername = `test_student_${Date.now()}`;

  try {
    // 1. Test Admin Login
    console.log('Test 1: Admin Login...');
    const loginRes = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, { username: 'SITORA', password: 'SITORATEACHER' });

    if (loginRes.statusCode === 200 && loginRes.body.token) {
      console.log('✔ Admin Login successful.');
      adminToken = loginRes.body.token;
    } else {
      console.error('✘ Admin Login failed:', loginRes.statusCode, loginRes.body);
      process.exit(1);
    }

    // 2. Test Fetch Profile (Me)
    console.log('\nTest 2: Fetch Admin Profile...');
    const meRes = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/me',
      method: 'GET',
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });

    if (meRes.statusCode === 200 && meRes.body.username === 'SITORA') {
      console.log(`✔ Fetch profile successful. Logged in as: ${meRes.body.name}`);
    } else {
      console.error('✘ Fetch profile failed:', meRes.statusCode, meRes.body);
      process.exit(1);
    }

    // 3. Test Create Student
    console.log('\nTest 3: Create Student...');
    const createStudRes = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/students',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      }
    }, {
      name: 'Verification Student',
      username: studentUsername,
      password: 'studentpassword',
      phone: '+998909876543',
      level: 'Beginner'
    });

    if (createStudRes.statusCode === 201) {
      console.log(`✔ Student account "${studentUsername}" created successfully.`);
    } else {
      console.error('✘ Create student failed:', createStudRes.statusCode, createStudRes.body);
      process.exit(1);
    }

    // 4. Test Fetch Settings
    console.log('\nTest 4: Fetch Global Settings...');
    const settingsRes = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/admin/settings',
      method: 'GET',
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });

    if (settingsRes.statusCode === 200 && settingsRes.body.testRewards) {
      console.log('✔ Global settings fetched successfully.');
      console.log('Current settings:', JSON.stringify(settingsRes.body));
    } else {
      console.error('✘ Fetch settings failed:', settingsRes.statusCode, settingsRes.body);
      process.exit(1);
    }

    console.log('\n--------------------------------------------------');
    console.log('ALL TESTS PASSED SUCCESSFULLY! BACKEND API IS 100% HEALTHY.');

  } catch (error) {
    console.error('Verification tests failed with error:', error.message);
    process.exit(1);
  }
};

runTests();
