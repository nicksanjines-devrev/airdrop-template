/**
 * Intelligent table name truncation for DevRev custom objects
 * DevRev constraint: max 10 characters, letters only + one optional underscore
 */
export class NameTruncator {
  private static readonly MAX_LENGTH = 10;
  private static readonly PREFIX = 'AT_';
  private static readonly AVAILABLE_LENGTH = NameTruncator.MAX_LENGTH - NameTruncator.PREFIX.length;

  /**
   * Generate a DevRev-compatible object name from an Airtable table name
   * Uses hybrid approach: business abbreviations + vowel removal + intelligent truncation
   */
  static generateObjectName(tableName: string): string {
    if (!tableName) return 'AT_Unknown';

    // Clean the input
    let cleaned = tableName.trim();

    // Apply hybrid truncation strategy
    let truncated = this.applyHybridTruncation(cleaned);

    // Ensure it fits within available length
    if (truncated.length > this.AVAILABLE_LENGTH) {
      truncated = truncated.substring(0, this.AVAILABLE_LENGTH);
    }

    // Ensure it's valid (letters only)
    truncated = this.sanitize(truncated);

    return this.PREFIX + truncated;
  }

  /**
   * Generate multiple name suggestions for user to choose from
   */
  static generateNameSuggestions(tableName: string): string[] {
    const suggestions: string[] = [];

    // Primary suggestion (hybrid approach)
    suggestions.push(this.generateObjectName(tableName));

    // Alternative approaches
    suggestions.push(this.PREFIX + this.abbreviateWords(tableName));
    suggestions.push(this.PREFIX + this.removeVowels(tableName));
    suggestions.push(this.PREFIX + this.keepWordStarts(tableName));

    // Remove duplicates and invalid names
    const uniqueValid = Array.from(new Set(suggestions))
      .filter((name) => this.isValidObjectName(name))
      .slice(0, 3); // Limit to 3 suggestions

    return uniqueValid;
  }

  /**
   * Validate that a custom object name meets DevRev requirements
   */
  static isValidObjectName(name: string): boolean {
    if (!name || name.length > this.MAX_LENGTH) return false;

    // Must start with AT_
    if (!name.startsWith(this.PREFIX)) return false;

    // Check remaining part (letters only, max one underscore total)
    const remaining = name.substring(this.PREFIX.length);
    if (!remaining) return false;

    // Only letters allowed in the remaining part
    return /^[a-zA-Z]+$/.test(remaining);
  }

  /**
   * Hybrid truncation approach combining multiple strategies
   */
  private static applyHybridTruncation(input: string): string {
    // Step 1: Apply common business abbreviations
    let result = this.applyBusinessAbbreviations(input);

    // Step 2: If still too long, remove spaces and apply word abbreviation
    if (result.length > this.AVAILABLE_LENGTH) {
      result = this.abbreviateWords(result);
    }

    // Step 3: If still too long, remove vowels
    if (result.length > this.AVAILABLE_LENGTH) {
      result = this.removeVowels(result);
    }

    // Step 4: Final truncation if needed
    if (result.length > this.AVAILABLE_LENGTH) {
      result = result.substring(0, this.AVAILABLE_LENGTH);
    }

    return result;
  }

  /**
   * Apply common business abbreviations
   */
  private static applyBusinessAbbreviations(input: string): string {
    const abbreviations: Record<string, string> = {
      management: 'Mgmt',
      customer: 'Cust',
      customers: 'Custs',
      project: 'Proj',
      projects: 'Projs',
      employee: 'Emp',
      employees: 'Emps',
      database: 'DB',
      records: 'Rec',
      information: 'Info',
      application: 'App',
      applications: 'Apps',
      development: 'Dev',
      marketing: 'Mkt',
      sales: 'Sales',
      support: 'Supp',
      service: 'Svc',
      services: 'Svcs',
      product: 'Prod',
      products: 'Prods',
      inventory: 'Inv',
      financial: 'Fin',
      account: 'Acct',
      accounts: 'Accts',
      contact: 'Cont',
      contacts: 'Conts',
      document: 'Doc',
      documents: 'Docs',
      invoice: 'Inv',
      invoices: 'Invs',
      transaction: 'Trans',
      transactions: 'Trans',
      report: 'Rpt',
      reports: 'Rpts',
    };

    let result = input;

    // Apply abbreviations (case insensitive)
    Object.entries(abbreviations).forEach(([full, abbrev]) => {
      const regex = new RegExp(`\\b${full}\\b`, 'gi');
      result = result.replace(regex, abbrev);
    });

    return result;
  }

  /**
   * Abbreviate each word by keeping first few characters
   */
  private static abbreviateWords(input: string): string {
    return input
      .split(/\s+/)
      .map((word) => {
        const clean = word.replace(/[^a-zA-Z]/g, '');
        if (clean.length <= 4) return clean;
        return clean.substring(0, Math.max(3, Math.ceil(clean.length / 2)));
      })
      .join('')
      .substring(0, this.AVAILABLE_LENGTH);
  }

  /**
   * Remove vowels but keep first character and consonants
   */
  private static removeVowels(input: string): string {
    const clean = input.replace(/[^a-zA-Z]/g, '');
    if (clean.length <= 1) return clean;

    // Keep first character, then remove vowels from the rest
    const first = clean[0];
    const rest = clean.substring(1).replace(/[aeiouAEIOU]/g, '');

    return (first + rest).substring(0, this.AVAILABLE_LENGTH);
  }

  /**
   * Keep first few characters of each word
   */
  private static keepWordStarts(input: string): string {
    return input
      .split(/\s+/)
      .map((word) => {
        const clean = word.replace(/[^a-zA-Z]/g, '');
        return clean.substring(0, Math.min(3, clean.length));
      })
      .join('')
      .substring(0, this.AVAILABLE_LENGTH);
  }

  /**
   * Sanitize string to contain only letters
   */
  private static sanitize(input: string): string {
    return input.replace(/[^a-zA-Z]/g, '');
  }
}

/**
 * Examples of how the truncation works:
 *
 * "Customer Records" → "AT_CustRec"
 * "Project Management Dashboard" → "AT_ProjMgm"
 * "Employee Database" → "AT_EmpDB"
 * "Sales Leads and Opportunities" → "AT_SaleLds"
 * "Financial Transactions History" → "AT_FinTrns"
 * "Product Inventory Management" → "AT_ProdInv"
 */
