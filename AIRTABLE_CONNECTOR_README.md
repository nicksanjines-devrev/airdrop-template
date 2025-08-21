# AirTable → DevRev Airdrop Connector

A comprehensive Airdrop snap-in that syncs data from AirTable to DevRev as custom objects.

## 🚀 Features

### ✅ **Implemented**
- **Personal Access Token Authentication** - Secure AirTable API authentication
- **Base Discovery** - Automatically fetch and display user's accessible AirTable bases
- **Table Selection** - Choose which tables to sync from the selected base
- **Intelligent Name Truncation** - Smart table name → DevRev object name mapping with user override
- **Comprehensive Field Mapping** - Support for all major AirTable field types
- **Custom Object Creation** - Automatic DevRev custom object schema creation
- **Rate Limiting** - Built-in handling for both AirTable and DevRev API limits
- **Incremental Sync** - Sync only changed records using "Last Modified Time"
- **Unidirectional Sync** - AirTable → DevRev only (as specified)

### 🔧 **Architecture**

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Airtable API  │ →  │  Airdrop Snap-in │ →  │    DevRev API   │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                               │
                               ├── AirtableClient
                               ├── FieldMapper  
                               ├── NameTruncator
                               ├── CustomObjectService
                               └── SyncService
```

## 📋 **Field Type Mapping**

| Airtable Field Type | DevRev Field Type | Transformation |
|-------------------|-----------------|----------------|
| Single line text | `text` | Direct mapping |
| Long text | `rich_text` | Direct mapping |
| Number | `double` | Direct mapping |
| Currency | `double` | Numeric value only |
| Percent | `double` | Decimal format (0.25 for 25%) |
| Checkbox | `boolean` | Direct mapping |
| Date | `date` | ISO 8601 date format |
| Date and time | `timestamp` | ISO 8601 timestamp |
| Single select | `text` | Selected option as text |
| Multiple select | `text` | Comma-separated values |
| Email | `text` | Email address as text |
| Phone number | `text` | Formatted phone as text |
| URL | `text` | URL as text |
| Attachment | `text` | File URLs as comma-separated text |
| Link to record | `text` | Record IDs/names as text |
| Formula | `double` or `text` | Detect numeric vs text results |
| Rating | `double` | Numeric rating value |
| Duration | `text` | Human-readable format (2h 30m 15s) |

## 🔧 **Setup Instructions**

### 1. **Authentication Setup**
1. Create an Airtable Personal Access Token at https://airtable.com/create/tokens
2. Grant appropriate scopes: `data.records:read`, `schema.bases:read`
3. Configure the token in DevRev when creating the connection

### 2. **Object Naming Convention**
- **Prefix**: `AT_` (required)
- **Max Length**: 10 characters total
- **Format**: Letters only + one optional underscore
- **Examples**: 
  - `"Customer Records"` → `"AT_CustRec"`
  - `"Project Management"` → `"AT_ProjMgm"`
  - `"Sales Leads"` → `"AT_SaleLds"`

### 3. **Sync Process**
1. **Base Selection**: Choose from available Airtable bases
2. **Table Selection**: Select which tables to sync
3. **Name Mapping**: Review/customize DevRev object names
4. **Schema Creation**: Custom objects automatically created in DevRev
5. **Data Sync**: Initial full sync, then incremental updates

## 📁 **Project Structure**

```
code/src/functions/external-system/
├── airtable-client.ts           # Airtable API integration
├── airtable-sync-service.ts     # Main orchestration service
├── devrev-custom-object-service.ts # DevRev custom object creation
├── field-mapping.ts             # Airtable → DevRev field mapping
├── name-truncation.ts           # Intelligent name truncation
├── external_domain_metadata.json # Schema configuration
└── initial_domain_mapping.json  # DevRev mapping configuration
```

## 🔄 **Sync Workflow**

### **Phase 1: Discovery**
1. Connect to Airtable using PAT
2. Fetch accessible bases
3. Present bases for user selection

### **Phase 2: Configuration**
1. Fetch tables from selected base
2. Generate suggested DevRev object names
3. Allow user customization
4. Analyze table schemas

### **Phase 3: Schema Creation**
1. Map Airtable fields → DevRev fields
2. Create custom object types in DevRev
3. Add custom field definitions

### **Phase 4: Data Sync**
1. Extract records from Airtable tables
2. Transform data according to field mappings
3. Create records in DevRev custom objects
4. Track sync progress and errors

## ⚡ **Performance Features**

### **Rate Limiting**
- **Airtable**: Automatic handling via official SDK
- **DevRev**: Exponential backoff with `Retry-After` header support
- **Batch Processing**: Configurable page sizes for large datasets

### **Incremental Sync**
- Uses Airtable's `Last Modified Time` field
- Configurable sync intervals
- Maintains sync state per table

### **Error Handling**
- Graceful handling of unsupported field types (convert to text)
- Individual record error isolation
- Comprehensive error reporting

## 🛠 **Configuration Examples**

### **Manifest.yaml Key Sections**
```yaml
name: Airtable
description: An Airdrop snap-in for syncing data between Airtable and DevRev

keyring_types:
  - id: airtable-pat-connection
    name: Airtable Connection
    external_system_name: Airtable
    secret_config:
      fields:
        - id: token
          name: Personal Access Token
          description: Airtable Personal Access Token
```

### **Example Sync Configuration**
```json
{
  "baseId": "appXXXXXXXXXXXXXX",
  "baseName": "Customer Management",
  "selectedTables": [
    {
      "tableId": "tblYYYYYYYYYYYYYY",
      "tableName": "Customers",
      "devrevObjectType": "AT_Custmrs",
      "isEnabled": true
    }
  ]
}
```

## 🧪 **Testing**

### **Local Testing**
```bash
# Build the project
npm run build

# Run tests
npm test

# Test with fixtures
npm run start -- --functionName extraction --fixturePath positive-case.json
```

### **Connection Testing**
The connector includes built-in connection testing:
- Validates Airtable API token
- Tests base access permissions
- Verifies DevRev API connectivity

## 🔍 **Debugging**

### **Common Issues**

1. **Authentication Errors**
   - Verify Airtable PAT has correct scopes
   - Check token hasn't expired
   - Ensure base permissions are adequate

2. **Object Name Conflicts**
   - DevRev object names must be unique
   - Use name suggestions or customize manually
   - Check 10-character limit

3. **Field Mapping Errors**
   - Review unsupported field types (converted to text)
   - Check field name sanitization
   - Verify data type conversions

### **Logging**
- Comprehensive console logging throughout sync process
- Error details with context
- Progress tracking for long-running operations

## 🚀 **Deployment**

1. **Deploy to DevRev Organization**
   ```bash
   npm run package
   # Upload build.tar.gz via DevRev admin panel
   ```

2. **Create Connection**
   - Navigate to DevRev → Connections
   - Select "Airtable Connection"
   - Enter Airtable Personal Access Token
   - Test connection

3. **Configure Sync**
   - Select Airtable base
   - Choose tables to sync
   - Customize object names if needed
   - Start initial sync

## 📚 **References**

- [DevRev Airdrop Documentation](https://developer.devrev.ai/airdrop/snap-in-template)
- [Airtable API Documentation](https://airtable.com/developers/web/api)
- [DevRev Custom Objects API](https://developer.devrev.ai/api-reference/customization/custom-objects-create)
- [DevRev Rate Limiting](https://developer.devrev.ai/about/rate-limits)

## 🤝 **Contributing**

This connector serves as a comprehensive template for Airtable integration. Key extension points:

- **Additional Field Types**: Extend `FieldMapper` for new Airtable field types
- **Bidirectional Sync**: Add loading functionality for DevRev → Airtable
- **Advanced Filtering**: Add support for Airtable views and formulas
- **Bulk Operations**: Optimize for large dataset handling

---

**Ready to sync your Airtable data to DevRev!** 🎉
