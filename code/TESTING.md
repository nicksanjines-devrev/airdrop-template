# Testing Guide for Airtable DevRev Connector

This guide explains how to test the Airtable DevRev Connector using both unit tests and integration tests with real Airtable data.

## 🧪 Test Types

### 1. Unit Tests
**What they test**: Core logic, field mapping, name truncation, validation
**Requirements**: None (no external dependencies)
**Runtime**: ~3-5 seconds

### 2. Airtable Integration Tests
**What they test**: Real Airtable API connections, data fetching, field analysis
**Requirements**: Valid Airtable Personal Access Token (PAT)
**Runtime**: ~30-60 seconds

### 3. DevRev Integration Tests
**What they test**: DevRev custom object creation, field management, record operations
**Requirements**: Valid DevRev Personal Access Token (PAT) + Test Organization
**Runtime**: ~60-120 seconds

## 🚀 Quick Start

### Run Unit Tests Only
```bash
npm run test:unit
```

### Run Airtable Integration Tests
```bash
# Method 1: Pass PAT as argument
npm run test:airtable your_airtable_pat_here

# Method 2: Set environment variable
AIRTABLE_PAT=your_pat_token npm run test:airtable

# Method 3: Use the test runner directly
node test-airtable-integration.js your_airtable_pat_here
```

### Run DevRev Integration Tests
```bash
# Method 1: Pass PAT as argument
npm run test:devrev your_devrev_pat_here

# Method 2: Set environment variable
DEVREV_PAT=your_devrev_pat npm run test:devrev

# Method 3: Use the test runner directly
node test-devrev-integration.js your_devrev_pat_here
```

### Run All Integration Tests
```bash
AIRTABLE_PAT=your_airtable_pat DEVREV_PAT=your_devrev_pat npm run test:integration
```

### Run All Tests
```bash
AIRTABLE_PAT=your_airtable_pat DEVREV_PAT=your_devrev_pat npm run test:all
```

## 🔑 Getting an Airtable Personal Access Token (PAT)

1. **Go to Airtable Developer Hub**: https://airtable.com/create/tokens
2. **Create a new token** with these scopes:
   - `data.records:read` - Read records from tables
   - `schema.bases:read` - Read base and table schema information
3. **Add access to your bases** - Select the bases you want to test with
4. **Copy the token** - It will look like `patABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890abcd`

⚠️ **Security Note**: Keep your PAT secure! Don't commit it to version control.

## 🔑 Getting a DevRev Personal Access Token (PAT)

1. **Go to your DevRev Organization Settings**
2. **Navigate to "Integrations" or "API Tokens"**
3. **Create a new Personal Access Token** with these permissions:
   - `schemas.custom.read` - Read custom object schemas
   - `schemas.custom.write` - Create/modify custom object types
   - `custom-objects.create` - Create custom object records
   - `custom-objects.read` - Read custom object records  
   - `custom-objects.write` - Update custom object records
4. **Copy the token** - It will look like `don:identity:dvrv-us-1:devo/123:token/456789abcdef...`

⚠️ **Important**: Use a **TEST DevRev organization** to avoid affecting production data!

⚠️ **Security Note**: Keep your DevRev PAT secure! Don't commit it to version control.

## 📋 What the Tests Cover

### Unit Tests (`**/__tests__/*.test.ts`)

#### FieldMapper Tests
- ✅ Creates all 6 external reference fields
- ✅ Maps Airtable field types to correct DevRev types
- ✅ Handles common field types (text, checkbox, number, date)
- ✅ Skips unsupported field types (button)

#### NameTruncator Tests  
- ✅ Generates valid DevRev object names with `AT_` prefix
- ✅ Truncates long names intelligently
- ✅ Validates names meet DevRev constraints (≤10 chars, letters only)
- ✅ Handles special characters and numbers

### Integration Tests (`**/*integration*.test.ts`)

#### Connection Tests
- ✅ Validates PAT authentication
- ✅ Tests API connectivity
- ✅ Verifies rate limiting handling

#### Base Discovery Tests
- ✅ Fetches list of accessible bases
- ✅ Validates base metadata structure
- ✅ Confirms base ID format (`app...`)

#### Table Operations Tests
- ✅ Lists tables within bases
- ✅ Fetches table metadata and field definitions
- ✅ Retrieves sample records
- ✅ Validates table/record ID formats (`tbl...`, `rec...`)

#### Field Mapping Integration Tests
- ✅ Analyzes real table structures
- ✅ Creates DevRev field mappings from actual Airtable fields
- ✅ Includes external reference fields in output
- ✅ Validates field type conversions

## 🎯 Example Test Output

### Successful Unit Tests
```
 PASS  src/functions/external-system/__tests__/field-mapping.test.ts
 PASS  src/functions/external-system/__tests__/name-truncation.test.ts

Test Suites: 2 passed, 2 total
Tests:       17 passed, 17 total
```

### Successful Integration Tests
```
🚀 Running Airtable Integration Tests...
📝 Using PAT: patABCDEFG...abcd

 PASS  src/functions/external-system/__tests__/airtable-integration.test.ts
   Airtable Integration Tests
     AirtableClient
       Connection and Authentication
         ✓ should successfully connect to Airtable API (2341 ms)
         ✓ should fetch accessible bases (3456 ms)
       Base and Table Operations
         ✓ should fetch tables from a base (2187 ms)
         ✓ should fetch table metadata including fields (2893 ms)
         ✓ should fetch records from a table (3241 ms)
     AirtableSyncService
       Discovery Operations
         ✓ should discover and list bases (2456 ms)
         ✓ should analyze table structure and create field mappings (4562 ms)

✅ Integration tests completed successfully!
```

## 🛠️ Troubleshooting

### Integration Tests Skipped
```
⚠️  No AIRTABLE_PAT environment variable provided. Integration tests will be skipped.
```
**Solution**: Provide a valid Airtable PAT using one of the methods above.

### Invalid PAT Format
```
❌ Error: Invalid Airtable PAT format
Expected format: pat followed by 40 alphanumeric characters
```
**Solution**: Double-check your PAT. It should start with `pat` and be 43 characters total.

### No Accessible Bases
```
Error: No Airtable bases found. Please ensure your PAT has access to at least one base.
```
**Solution**: Make sure your PAT has access to at least one Airtable base with read permissions.

### Rate Limit Errors
```
Failed to fetch: Rate limit exceeded
```
**Solution**: Wait a few minutes and try again. The tests respect Airtable's rate limits.

## 🔍 Understanding Test Results

### Field Mapping Validation
The integration tests will show you exactly how your Airtable fields are mapped:
- **Text fields** → `text` DevRev field type
- **Numbers** → `double` DevRev field type  
- **Checkboxes** → `bool` DevRev field type
- **Dates** → `date` or `timestamp` DevRev field types

### External Reference Fields
Every DevRev custom object gets these tracking fields:
- `external_id` - Airtable record ID
- `external_url` - Direct link to Airtable record
- `external_system_type` - Always "airtable"
- `last_synced_at` - Timestamp of last sync
- `airtable_base_id` - Source Airtable base
- `airtable_table_id` - Source Airtable table

### Name Truncation Examples
- `Customer Database` → `AT_CustDb`
- `Project Management Tasks` → `AT_ProjMg`
- `User Feedback & Reviews` → `AT_UsrFdb`

## 📝 Adding More Tests

To add your own tests:

1. **Unit tests**: Add to existing `__tests__/*.test.ts` files
2. **Integration tests**: Add to `airtable-integration.test.ts`
3. **New test suites**: Create new `*.test.ts` files in `__tests__/` folders

Example test structure:
```typescript
describe('My Feature', () => {
  it('should do something specific', () => {
    // Arrange
    const input = 'test data';
    
    // Act  
    const result = myFunction(input);
    
    // Assert
    expect(result).toBe('expected output');
  });
});
```

## 🎉 Success Criteria

Your Airtable connector is ready when:
- ✅ All unit tests pass
- ✅ Integration tests connect to your Airtable account
- ✅ Base and table discovery works
- ✅ Field mappings are generated correctly
- ✅ External reference fields are included

Happy testing! 🚀
