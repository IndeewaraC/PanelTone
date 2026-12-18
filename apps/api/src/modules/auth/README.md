# Authentication module

Planned: username/password registration, login, logout, session verification, expiry and failed-attempt throttling. Use a maintained password-hashing library with a memory-hard algorithm and secure, HttpOnly session cookies. The previous chat proposed 16-character passwords, five-attempt lockout and 30-minute sessions; these remain requirements to implement and test.

There are no authentication endpoints yet. Future photo, analysis and work-order routes must check the authenticated owner before accessing records. Store session token hashes in `user_sessions`, never raw tokens. Production requires HTTPS and CSRF protection for cookie-authenticated writes.
