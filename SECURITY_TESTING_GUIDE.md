# Security Testing Guide for Tickr Application

## Phase 1: Setup Testing Environment

### 1.1 Install Security Testing Tools

```bash
# Install OWASP ZAP (Web Application Security Scanner)
# Download from: https://www.zaproxy.org/download/

# Install Burp Suite Community Edition
# Download from: https://portswigger.net/burp/communitydownload

# Install Node.js security scanners
npm install -g npm-audit
npm install -g snyk

# Install React security scanner
npm install --save-dev eslint-plugin-security
```

### 1.2 Setup Test Environment
- Create a separate test/staging environment
- Never test on production
- Use test data only
- Document all findings

---

## Phase 2: Automated Vulnerability Scanning

### 2.1 Dependency Scanning
```bash
# Check for vulnerable npm packages
npm audit

# Deep dependency scan with Snyk
npx snyk test

# Fix vulnerabilities
npm audit fix
```

### 2.2 Static Code Analysis
```bash
# ESLint security plugin
npm install --save-dev eslint-plugin-security

# Add to .eslintrc.json:
{
  "plugins": ["security"],
  "extends": ["plugin:security/recommended"]
}
```

### 2.3 OWASP ZAP Automated Scan
1. Start ZAP
2. Configure browser proxy (127.0.0.1:8080)
3. Navigate through your application
4. Run "Quick Scan" or "Full Scan"
5. Review findings in "Alerts" tab

---

## Phase 3: Manual Testing Checklist

### 3.1 Authentication & Authorization Testing

#### Test Cases:
- [ ] **Token Storage**: Check if tokens are in localStorage (VULNERABLE - found in your code)
  - Location: `api-base.ts` line 40, 50
  - Risk: XSS can steal tokens from localStorage
  - Test: Try accessing `localStorage.getItem('IDToken')` via XSS

- [ ] **Token Transmission**: Check if tokens are sent in headers
  - Location: `api-base.ts` line 62
  - Test: Intercept requests with Burp Suite
  - Verify: Token should be in Authorization header, not URL

- [ ] **Session Management**: Test session timeout
  - Test: Leave session idle, check if token expires
  - Test: Multiple concurrent sessions

- [ ] **Authorization Bypass**: Test if you can access other users' data
  - Test: Change job_id, user_id in API calls
  - Test: Try accessing admin endpoints with regular user token

#### How to Test:
```javascript
// In browser console, test token access:
console.log(localStorage.getItem('IDToken'));

// Try to access other user's data:
// Change job_id in URL: /case-details?job_id=OTHER_USER_ID
```

### 3.2 Cross-Site Scripting (XSS) Testing

#### Stored XSS:
- [ ] **Form Inputs**: Test all textarea and input fields
  - Location: `dynamicForm.tsx` lines 513-524
  - Payload: `<script>alert('XSS')</script>`
  - Payload: `<img src=x onerror="alert('XSS')">`

- [ ] **API Data Rendering**: Test if API responses contain user input
  - Location: `case-details/page.tsx` line 592 `{item.text}`
  - If `item.text` comes from user input, test with XSS payloads
  - React escapes by default, but verify

#### Reflected XSS:
- [ ] **URL Parameters**: Test all URL parameters
  - Location: `case-details/page.tsx` lines 24-28
  - Test URL: `?job_id=<script>alert('XSS')</script>`
  - Test URL: `?package=<img src=x onerror="alert('XSS')">`

#### DOM-based XSS:
- [ ] **dangerouslySetInnerHTML**: High risk area
  - Location: `MFTopBar.tsx` line 557
  - If `svgString` comes from user input, it's vulnerable
  - Test: Inject `<svg><script>alert('XSS')</script></svg>`

#### Test Payloads:
```javascript
// Basic
<script>alert('XSS')</script>
<img src=x onerror="alert('XSS')">
<svg onload="alert('XSS')">

// Advanced
"><script>alert('XSS')</script>
'><script>alert('XSS')</script>
"><img src=x onerror="alert('XSS')">
<iframe src="javascript:alert('XSS')">
<body onload=alert('XSS')>
```

### 3.3 Cross-Site Request Forgery (CSRF) Testing

#### Test Cases:
- [ ] **State-Changing Operations**: Test POST/PUT/DELETE requests
  - Location: All API calls in `api-base.ts`
  - Test: Create a malicious HTML page that submits forms
  - Verify: CSRF tokens or SameSite cookies

#### How to Test:
```html
<!-- Create test.html on external server -->
<form action="https://your-app.com/api/endpoint" method="POST">
  <input name="data" value="malicious">
</form>
<script>document.forms[0].submit();</script>
```

### 3.4 SQL Injection / NoSQL Injection Testing

#### Test Cases:
- [ ] **API Parameters**: Test all API parameters
  - Location: All API calls
  - Payload: `' OR '1'='1`
  - Payload: `'; DROP TABLE users--`
  - Payload: `{"$ne": null}` (NoSQL)

#### Test Payloads:
```javascript
// SQL Injection
' OR '1'='1
'; DROP TABLE users--
' UNION SELECT * FROM users--

// NoSQL Injection
{"$ne": null}
{"$gt": ""}
{"$where": "this.password == this.username"}
```

### 3.5 Insecure Direct Object Reference (IDOR) Testing

#### Test Cases:
- [ ] **URL Parameters**: Test if you can access other users' resources
  - Location: `case-details/page.tsx` line 24 `job_id`
  - Test: Change `job_id` to another user's ID
  - Test: Try accessing without authentication

#### How to Test:
```
# Original URL
/case-details?job_id=123&package=demo

# Try accessing other user's data
/case-details?job_id=456&package=demo

# Try without authentication
# Clear localStorage and try accessing
```

### 3.6 Security Misconfiguration Testing

#### Test Cases:
- [ ] **Error Messages**: Check if errors expose sensitive info
  - Test: Trigger errors, check if stack traces are shown
  - Test: Check if API errors reveal internal structure

- [ ] **CORS Configuration**: Test CORS headers
  - Test: Make cross-origin requests
  - Verify: Proper CORS headers are set

- [ ] **Security Headers**: Check for security headers
  - Test: Use securityheaders.com or browser DevTools
  - Check for: Content-Security-Policy, X-Frame-Options, etc.

#### How to Test:
```bash
# Check security headers
curl -I https://your-app.com

# Look for:
# X-Frame-Options
# X-Content-Type-Options
# Content-Security-Policy
# Strict-Transport-Security
```

### 3.7 Sensitive Data Exposure Testing

#### Test Cases:
- [ ] **Token Storage**: Already identified - tokens in localStorage
  - Risk: XSS can steal tokens
  - Recommendation: Use httpOnly cookies instead

- [ ] **API Responses**: Check if sensitive data is exposed
  - Test: Intercept API responses with Burp Suite
  - Check: Passwords, tokens, internal IDs, etc.

- [ ] **Client-Side Storage**: Check localStorage, sessionStorage
  - Test: Inspect browser storage
  - Check: What data is stored, is it sensitive?

#### How to Test:
```javascript
// In browser console
console.log(localStorage);
console.log(sessionStorage);

// Check all stored data
Object.keys(localStorage).forEach(key => {
  console.log(key, localStorage.getItem(key));
});
```

### 3.8 File Upload Testing

#### Test Cases:
- [ ] **File Type Validation**: Test if malicious files can be uploaded
  - Location: File upload in `dynamicForm.tsx`
  - Test: Upload .exe, .php, .js files
  - Test: Upload files with double extensions (.jpg.php)

- [ ] **File Size Limits**: Test file size restrictions
  - Test: Upload very large files
  - Test: Check if server handles it properly

- [ ] **Malicious File Content**: Test if files are scanned
  - Test: Upload files with embedded scripts
  - Test: Upload files with malicious metadata

#### Test Files:
```bash
# Create test files
echo "<script>alert('XSS')</script>" > test.jpg
echo "<?php system($_GET['cmd']); ?>" > test.php
```

### 3.9 API Security Testing

#### Test Cases:
- [ ] **Rate Limiting**: Test if API has rate limits
  - Test: Send many requests quickly
  - Verify: Rate limiting is implemented

- [ ] **Input Validation**: Test all API inputs
  - Test: Very long strings
  - Test: Special characters
  - Test: SQL/NoSQL injection payloads

- [ ] **Authentication**: Test API without tokens
  - Test: Make API calls without Authorization header
  - Verify: Proper 401 responses

#### How to Test with Burp Suite:
1. Configure browser to use Burp proxy
2. Navigate through application
3. Intercept requests
4. Modify parameters
5. Test for vulnerabilities

---

## Phase 4: Specific Areas to Test in Your Application

### 4.1 Authentication Flow
**Files to Review:**
- `api-base.ts` - Token handling
- Login page - Authentication logic

**Test Cases:**
- [ ] Can you bypass login?
- [ ] Can you access tokens without login?
- [ ] Does session expire properly?
- [ ] Can you use expired tokens?

### 4.2 Form Submissions
**Files to Review:**
- `dynamicForm.tsx` - Form handling
- `validate-creative/page.tsx` - Form submission

**Test Cases:**
- [ ] XSS in all input fields
- [ ] SQL injection in form data
- [ ] CSRF on form submissions
- [ ] File upload vulnerabilities

### 4.3 API Endpoints
**Files to Review:**
- All files in `hooks/usetickr.tsx`
- API base files

**Test Cases:**
- [ ] IDOR in all endpoints
- [ ] Missing authentication
- [ ] Missing authorization
- [ ] Input validation

### 4.4 URL Parameters
**Files to Review:**
- `case-details/page.tsx` - URL params
- `validate-creative/page.tsx` - URL params

**Test Cases:**
- [ ] Reflected XSS in all URL params
- [ ] IDOR via URL params
- [ ] Path traversal attempts

---

## Phase 5: Tools and Commands

### 5.1 Browser DevTools Testing
```javascript
// Test localStorage access
localStorage.getItem('IDToken')

// Test XSS
document.body.innerHTML = '<script>alert("XSS")</script>'

// Test DOM manipulation
document.cookie

// Test CSP
// Check Console for CSP violations
```

### 5.2 Burp Suite Testing
1. **Proxy Tab**: Intercept and modify requests
2. **Repeater**: Test individual requests
3. **Intruder**: Automated parameter testing
4. **Scanner**: Automated vulnerability scanning

### 5.3 OWASP ZAP Testing
1. **Quick Start**: Automated scan
2. **Spider**: Crawl application
3. **Active Scan**: Deep vulnerability scan
4. **Fuzzer**: Test input parameters

### 5.4 Manual Testing Scripts
```bash
# Test for SQL injection
curl "https://your-app.com/api/endpoint?id=' OR '1'='1"

# Test for XSS
curl "https://your-app.com/api/endpoint?param=<script>alert(1)</script>"

# Test authentication
curl -H "Authorization: invalid_token" "https://your-app.com/api/endpoint"
```

---

## Phase 6: Documenting Findings

### 6.1 Vulnerability Report Template

```markdown
## Vulnerability: [Title]

**Severity**: Critical/High/Medium/Low
**Location**: File path and line number
**Description**: What the vulnerability is
**Steps to Reproduce**:
1. Step 1
2. Step 2
3. Step 3

**Proof of Concept**:
[Code/URL/Screenshot]

**Impact**: What an attacker could do
**Recommendation**: How to fix it
```

### 6.2 Priority Matrix

**Critical**: 
- Remote Code Execution
- SQL Injection
- Authentication Bypass

**High**:
- Stored XSS
- IDOR
- CSRF on critical operations

**Medium**:
- Reflected XSS
- Information Disclosure
- Missing Security Headers

**Low**:
- Missing HTTPS
- Weak Password Policy
- Information Leakage in Errors

---

## Phase 7: Remediation

### 7.1 Immediate Fixes Needed

1. **Token Storage** (Critical)
   - Move tokens from localStorage to httpOnly cookies
   - Implement token refresh mechanism

2. **Input Validation** (High)
   - Validate all user inputs
   - Sanitize before rendering

3. **Security Headers** (Medium)
   - Add Content-Security-Policy
   - Add X-Frame-Options
   - Add Strict-Transport-Security

### 7.2 Long-term Improvements

1. Implement proper authentication/authorization
2. Add rate limiting
3. Implement CSRF protection
4. Regular security audits
5. Penetration testing schedule

---

## Resources

- OWASP Top 10: https://owasp.org/www-project-top-ten/
- OWASP Testing Guide: https://owasp.org/www-project-web-security-testing-guide/
- PortSwigger Web Security Academy: https://portswigger.net/web-security
- React Security Best Practices: https://reactjs.org/docs/dom-elements.html#dangerouslysetinnerhtml

---

## Legal Notice

⚠️ **IMPORTANT**: Only test on systems you own or have explicit written permission to test. Unauthorized testing is illegal and can result in criminal charges.

