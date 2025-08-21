#!/usr/bin/env node
/* eslint-disable */

/**
 * Airtable Integration Test Runner
 * 
 * This script helps you run integration tests against a real Airtable account.
 * 
 * Usage:
 *   node test-airtable-integration.js <YOUR_AIRTABLE_PAT>
 * 
 * Or set environment variable:
 *   AIRTABLE_PAT=your_pat_token npm run test:integration
 */

const { execSync } = require('child_process');
const path = require('path');

// Get PAT from command line argument or environment
const pat = process.argv[2] || process.env.AIRTABLE_PAT;

if (!pat) {
  console.error('❌ Error: Airtable Personal Access Token (PAT) is required\n');
  console.log('Usage:');
  console.log('  node test-airtable-integration.js <YOUR_AIRTABLE_PAT>');
  console.log('  OR');
  console.log('  AIRTABLE_PAT=your_pat_token npm run test:integration\n');
  console.log('To get a PAT:');
  console.log('  1. Go to https://airtable.com/create/tokens');
  console.log('  2. Create a new token with these scopes:');
  console.log('     - data.records:read');
  console.log('     - schema.bases:read');
  console.log('  3. Copy the token and use it with this script\n');
  process.exit(1);
}

// Validate PAT format (Airtable PATs can have dots and varying lengths)
if (!pat.match(/^pat[a-zA-Z0-9.]{10,}$/)) {
  console.error('❌ Error: Invalid Airtable PAT format');
  console.log('Expected format: pat followed by alphanumeric characters and dots');
  console.log('Example: patABCDEFGHIJK.1234567890abcdef...');
  process.exit(1);
}

console.log('🚀 Running Airtable Integration Tests...\n');
console.log(`📝 Using PAT: ${pat.substring(0, 10)}...${pat.substring(pat.length - 4)}`);
console.log('⏱️  This may take 30-60 seconds depending on your Airtable data\n');

try {
  // Set environment variable and run Jest with specific test pattern
  const env = { ...process.env, AIRTABLE_PAT: pat };
  
  execSync('npx jest --testNamePattern="Airtable Integration Tests" --verbose', {
    stdio: 'inherit',
    env: env,
    cwd: __dirname
  });
  
  console.log('\n✅ Integration tests completed successfully!');
  
} catch (error) {
  console.error('\n❌ Integration tests failed');
  console.error('This could be due to:');
  console.error('  - Invalid PAT or insufficient permissions');
  console.error('  - No accessible Airtable bases');
  console.error('  - Network connectivity issues');
  console.error('  - Airtable API rate limits\n');
  
  if (error.status) {
    process.exit(error.status);
  } else {
    process.exit(1);
  }
}
