#!/usr/bin/env node
/* eslint-disable */

/**
 * DevRev Integration Test Runner
 * 
 * This script helps you run integration tests against a real DevRev organization.
 * 
 * Usage:
 *   node test-devrev-integration.js <YOUR_DEVREV_PAT> [DEVREV_ENDPOINT]
 * 
 * Or set environment variables:
 *   DEVREV_PAT=your_devrev_pat DEVREV_ENDPOINT=https://api.devrev.ai npm run test:devrev
 */

const { execSync } = require('child_process');
const path = require('path');

// Get PAT and endpoint from command line arguments or environment
const pat = process.argv[2] || process.env.DEVREV_PAT;
const endpoint = process.argv[3] || process.env.DEVREV_ENDPOINT || 'https://api.devrev.ai';

if (!pat) {
  console.error('❌ Error: DevRev Personal Access Token (PAT) is required\n');
  console.log('Usage:');
  console.log('  node test-devrev-integration.js <YOUR_DEVREV_PAT> [DEVREV_ENDPOINT]');
  console.log('  OR');
  console.log('  DEVREV_PAT=your_devrev_pat npm run test:devrev\n');
  console.log('To get a DevRev PAT:');
  console.log('  1. Go to your DevRev organization settings');
  console.log('  2. Navigate to "Integrations" or "API Tokens"');
  console.log('  3. Create a new Personal Access Token with these permissions:');
  console.log('     - schemas.custom.read');
  console.log('     - schemas.custom.write');
  console.log('     - custom-objects.create');
  console.log('     - custom-objects.read');
  console.log('     - custom-objects.write');
  console.log('  4. Copy the token (format: don:identity:dvrv-us-1:devo/xxx:token/yyy)\n');
  console.log('⚠️  Important: Use a TEST organization to avoid affecting production data!');
  process.exit(1);
}

// Validate PAT format (DevRev tokens can be either don:identity: format or JWT format)
const isDonIdentityToken = pat.match(/^don:identity:/);
const isJwtToken = pat.match(/^eyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*$/);

if (!isDonIdentityToken && !isJwtToken) {
  console.error('❌ Error: Invalid DevRev PAT format');
  console.log('Expected format:');
  console.log('  - Classic PAT: don:identity:dvrv-us-1:devo/xxx:token/yyy');
  console.log('  - JWT Token: eyJhbGciOiJSUzI1NiIs... (JWT format)');
  process.exit(1);
}

// Validate endpoint format
if (!endpoint.match(/^https:\/\//)) {
  console.error('❌ Error: Invalid DevRev endpoint format');
  console.log('Expected format: https://api.devrev.ai or similar HTTPS URL');
  process.exit(1);
}

console.log('🚀 Running DevRev Integration Tests...\n');
console.log(`📝 Using PAT: ${pat.substring(0, 25)}...${pat.substring(pat.length - 8)}`);
console.log(`🌐 Using Endpoint: ${endpoint}`);
console.log('⏱️  This may take 60-120 seconds depending on DevRev API response times');
console.log('⚠️  This will create test custom objects in your DevRev org!');
console.log('✅ Starting DevRev integration tests...\n');

try {
  // Set environment variables and run Jest with specific test pattern
  const env = { 
    ...process.env, 
    DEVREV_PAT: pat,
    DEVREV_ENDPOINT: endpoint
  };
  
  execSync('npx jest --testNamePattern="DevRev Integration Tests" --verbose --detectOpenHandles', {
    stdio: 'inherit',
    env: env,
    cwd: __dirname
  });
  
  console.log('\n✅ DevRev integration tests completed successfully!');
  console.log('\n📋 Test objects created in your DevRev org:');
  console.log('   - Random test objects with names like AT_XXXXX');
  console.log('\n🧹 Cleanup: You may want to manually remove these test objects from your DevRev org');
  
} catch (error) {
  console.error('\n❌ DevRev integration tests failed');
  console.error('This could be due to:');
  console.error('  - Invalid PAT or insufficient permissions');
  console.error('  - Wrong DevRev endpoint');
  console.error('  - Network connectivity issues');
  console.error('  - DevRev API rate limits');
  console.error('  - Missing required permissions on the PAT\n');
  
  console.log('Required permissions:');
  console.log('  - schemas.custom.read');
  console.log('  - schemas.custom.write'); 
  console.log('  - custom-objects.create');
  console.log('  - custom-objects.read');
  console.log('  - custom-objects.write\n');
  
  if (error.status) {
    process.exit(error.status);
  } else {
    process.exit(1);
  }
}
