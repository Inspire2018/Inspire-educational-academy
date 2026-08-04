const assert = require('assert');

const API_URL = 'http://localhost:5000/api/v1';

async function request(endpoint, options = {}) {
  const res = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) {
    const error = new Error(data.message || 'API Error');
    error.response = { data };
    throw error;
  }
  return { data };
}

async function runVerification() {
  console.log('--- STARTING V1 END-TO-END VERIFICATION ---\n');
  
  let superAdminToken = '';
  let superAdminRefreshToken = '';
  let newAdminToken = '';
  
  let newAdminId = '';
  let createdStudentId = '';
  
  try {
    // 1. Super Admin Login
    console.log('[TEST 1] Super Admin Login');
    const loginRes = await request('/auth/login', {
      method: 'POST',
      body: {
        username: 'admin@inspire123',
        password: 'password123'
      }
    });
    console.log('Login response:', loginRes.data);
    assert.strictEqual(loginRes.data.success, true);
    superAdminToken = loginRes.data.data.accessToken;
    superAdminRefreshToken = loginRes.data.data.refreshToken;
    console.log('✅ Super Admin login successful');

    // 2. Refresh Token
    console.log('\n[TEST 2] Refresh Token');
    const refreshRes = await request('/auth/refresh', {
      method: 'POST',
      body: {
        refreshToken: superAdminRefreshToken
      }
    });
    assert.strictEqual(refreshRes.data.success, true);
    superAdminToken = refreshRes.data.data.accessToken;
    console.log('✅ Token refresh successful');

    const authHeaders = { Authorization: `Bearer ${superAdminToken}` };

    // 3. Multi-Admin Creation
    console.log('\n[TEST 3] Multi-Admin Management');
    const createAdminRes = await request('/admins', {
      method: 'POST',
      headers: authHeaders,
      body: {
        email: 'testadmin@inspireacademy.edu.in'
      }
    });
    console.log('Admin create response:', createAdminRes.data);
    assert.ok(createAdminRes.data.success || createAdminRes.data.status === 'success');
    
    const adminCreds = createAdminRes.data.data.admin ? createAdminRes.data.data.admin.credentials : createAdminRes.data.data.credentials;
    newAdminId = createAdminRes.data.data.admin ? createAdminRes.data.data.admin.id : createAdminRes.data.data.id;
    console.log(`✅ Admin created. Username: ${adminCreds.username}`);

    // 4. New Admin Login
    console.log('\n[TEST 4] New Admin Login');
    const newAdminLoginRes = await request('/auth/login', {
      method: 'POST',
      body: {
        username: adminCreds.username,
        password: adminCreds.password
      }
    });
    newAdminToken = newAdminLoginRes.data.data.accessToken;
    console.log('✅ New Admin logged in successfully');
    
    const newAdminHeaders = { Authorization: `Bearer ${newAdminToken}` };

    // 5. Student Admission (Creates parent auto)
    console.log('\n[TEST 5] Student Admission Flow');
    const studentData = {
      firstName: 'John',
      lastName: 'Doe',
      dateOfBirth: '2010-01-01T00:00:00.000Z',
      gender: 'MALE',
      admissionDate: new Date().toISOString(),
      fatherName: 'Mr. Doe',
      motherName: 'Mrs. Doe',
      parentPhone: '9876543210',
      houseAddress: '123 Test St'
    };
    
    const studentRes = await request('/students', {
      method: 'POST',
      headers: newAdminHeaders,
      body: studentData
    });
    console.log('Student create response:', studentRes.data);
    assert.ok(studentRes.data.success || studentRes.data.status === 'success');
    assert.ok(studentRes.data.data.credentials);
    assert.ok(studentRes.data.data.credentials.student);
    assert.ok(studentRes.data.data.credentials.parent);
    createdStudentId = studentRes.data.data.id;
    console.log('✅ Student and Parent credentials auto-generated successfully');

    // 6. Teacher Onboarding
    console.log('\n[TEST 6] Teacher Onboarding Flow');
    const teacherData = {
      firstName: 'Alice',
      lastName: 'Smith',
      email: 'alice@inspire.edu',
      designation: 'Math Teacher',
      qualification: 'M.Sc Math',
      joiningDate: new Date().toISOString()
    };
    const teacherRes = await request('/teachers', {
      method: 'POST',
      headers: newAdminHeaders,
      body: teacherData
    });
    console.log('Teacher create response:', teacherRes.data);
    assert.ok(teacherRes.data.success || teacherRes.data.status === 'success');
    assert.ok(teacherRes.data.data.credentials);
    console.log('✅ Teacher created and credentials generated');

    console.log('\n--- ALL E2E TESTS PASSED SUCCESSFULLY! ---');
  } catch (err) {
    console.error('\n❌ TEST FAILED!');
    if (err.response) {
      console.error('API Error:', err.response.data);
    } else {
      console.error(err);
    }
  }
}

runVerification();
