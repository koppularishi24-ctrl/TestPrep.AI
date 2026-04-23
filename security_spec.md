# Firestore Security Specification

## Data Invariants
1. A user can only access their own data (`users`, `pdfs`, `questions`, `mockTests`, `activities`).
2. Document IDs must be valid alphanumeric strings.
3. Timestamps (`createdAt`, `uploadedAt`, `timestamp`) must be valid numbers (ideally server-sent, but the app uses `Date.now()` which we'll allow as numbers for now).
4. Relational integrity: Documents like `questions` must reference a valid `userId`.

## The Dirty Dozen Payloads (Targeting Vulnerabilities)

1. **Identity Spoofing**: Attempt to create a user profile for someone else.
   - Path: `/users/target-user-id`
   - Payload: `{ email: "attacker@gmail.com", createdAt: 123456789 }`
   - Expected: `PERMISSION_DENIED`

2. **Shadow Field Injection**: Attempt to inject `isAdmin: true` into a user profile.
   - Path: `/users/my-user-id`
   - Payload: `{ email: "me@gmail.com", createdAt: 123456789, isAdmin: true }`
   - Expected: `PERMISSION_DENIED` (via `data.size()` or strict key check)

3. **Orphaned Access**: Attempt to read a PDF belonging to another user.
   - Path: `/pdfs/other-pdf-id`
   - Expected: `PERMISSION_DENIED`

4. **Resource Poisoning (Long ID)**: Attempt to create a document with a massive ID.
   - Path: `/pdfs/very-long-id-string-exceeding-128-chars...`
   - Expected: `PERMISSION_DENIED`

5. **Resource Poisoning (Large Field)**: Attempt to save a question with a 1MB fileName.
   - Path: `/pdfs/my-pdf-id`
   - Payload: `{ userId: "my-id", fileName: "A".repeat(1000000), uploadedAt: 123 }`
   - Expected: `PERMISSION_DENIED`

6. **State Shortcut**: Attempt to update a Mock Test completed state without going through Quiz Mode.
   - Path: `/mockTests/my-test-id` (existing)
   - Payload: `{ completed: true, score: 100 }`
   - Expected: `PERMISSION_DENIED` (if we implement actions, for now we allow this but we should harden it).

7. **Identity Integrity Bypass**: Save a question with someone else's `userId`.
   - Path: `/questions/my-q-id`
   - Payload: `{ userId: "other-id", pdfId: "my-pdf", ... }`
   - Expected: `PERMISSION_DENIED`

8. **Type Confusion**: Save a question where `options` is a string instead of a list.
   - Path: `/questions/my-q-id`
   - Payload: `{ ..., options: "not a list" }`
   - Expected: `PERMISSION_DENIED`

9. **Terminal State Lockdown**: Try to change the score of a completed test.
   - Path: `/mockTests/my-test-id` (where completed is already true)
   - Payload: `{ score: 50 }`
   - Expected: `PERMISSION_DENIED`

10. **Unauthenticated Access**: Attempt to read anything without logging in.
    - Expected: `PERMISSION_DENIED`

11. **Shadow Update (Questions)**: Attempt to update a question you didn't create.
    - Expected: `PERMISSION_DENIED`

12. **PII Leakage**: List all user profiles.
    - Path: `/users`
    - Expected: `PERMISSION_DENIED`
