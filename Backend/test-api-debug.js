import fetch from 'node-fetch';

async function testAPIDebug() {
  try {
    console.log('Testing availability API with different parameters...');
    
    // Test 1: Current month (October 2024)
    console.log('\n=== Test 1: October 2024 ===');
    const response1 = await fetch('http://localhost:3000/api/calendar/availability?year=2024&month=10');
    const data1 = await response1.json();
    console.log('October 2024 - Found slots:', data1.data.slots.length);
    
    // Test 2: November 2024
    console.log('\n=== Test 2: November 2024 ===');
    const response2 = await fetch('http://localhost:3000/api/calendar/availability?year=2024&month=11');
    const data2 = await response2.json();
    console.log('November 2024 - Found slots:', data2.data.slots.length);
    
    // Test 3: With specific Qari ID
    console.log('\n=== Test 3: With Qari ID 40 ===');
    const response3 = await fetch('http://localhost:3000/api/calendar/availability?year=2024&month=10&qariId=40');
    const data3 = await response3.json();
    console.log('With Qari ID 40 - Found slots:', data3.data.slots.length);
    if (data3.data.slots.length > 0) {
      console.log('Sample slot:', data3.data.slots[0]);
    }
    
    // Test 4: Debug endpoint
    console.log('\n=== Test 4: Debug endpoint ===');
    const response4 = await fetch('http://localhost:3000/api/calendar/debug/slots/2024-10-21');
    const data4 = await response4.json();
    console.log('Debug slots for 2024-10-21:', JSON.stringify(data4, null, 2));
    
  } catch (error) {
    console.error('Error testing API:', error.message);
  }
}

testAPIDebug();
