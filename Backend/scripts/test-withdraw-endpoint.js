import fetch from 'node-fetch';

const API_URL = 'http://localhost:3000';

async function testWithdrawEndpoint() {
    try {
        console.log('🧪 Testing withdraw endpoint...\n');

        // First, you need to login to get a token
        // Replace with actual Qari credentials
        const loginResponse = await fetch(`${API_URL}/api/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email: 'qari@example.com', // Replace with actual Qari email
                password: 'password123' // Replace with actual password
            })
        });

        const loginData = await loginResponse.json();

        if (!loginData.success) {
            console.error('❌ Login failed:', loginData.message);
            console.log('\n⚠️  Please update the credentials in this script with a valid Qari account');
            return;
        }

        const token = loginData.token;
        console.log('✅ Login successful\n');

        // Test getting stats
        console.log('📊 Testing GET /api/earnings/stats...');
        const statsResponse = await fetch(`${API_URL}/api/earnings/stats`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        const statsData = await statsResponse.json();
        console.log('Stats:', JSON.stringify(statsData, null, 2));
        console.log('');

        // Test getting payment method
        console.log('💳 Testing GET /api/earnings/payment-method...');
        const pmResponse = await fetch(`${API_URL}/api/earnings/payment-method`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        const pmData = await pmResponse.json();
        console.log('Payment Method:', JSON.stringify(pmData, null, 2));
        console.log('');

        // Test creating withdrawal (with a small amount)
        console.log('💰 Testing POST /api/earnings/withdraw...');
        const withdrawResponse = await fetch(`${API_URL}/api/earnings/withdraw`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                amount: 10.00
            })
        });
        const withdrawData = await withdrawResponse.json();
        console.log('Withdraw Response:', JSON.stringify(withdrawData, null, 2));
        console.log('');

        if (withdrawData.success) {
            console.log('✅ Withdrawal endpoint is working!');
        } else {
            console.log('❌ Withdrawal failed:', withdrawData.message);
        }

    } catch (error) {
        console.error('❌ Error testing withdraw endpoint:', error);
    }
}

testWithdrawEndpoint();
