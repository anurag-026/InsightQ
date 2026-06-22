# Security — JWT, OAuth2, Auth0

BankStack uses Auth0 + zero-trust. Streamflix uses self-hosted RS256 + JWKS.

## Q: RS256 vs HS256

### Answer

HS256: symmetric secret — any verifier needs signing key. RS256: private key signs, public key verifies via JWKS — resource servers never hold signing secret. Production multi-service → RS256 (both projects).

---

## Q: M2M vs user JWT relay (BankStack)

### Answer

**User JWT relay:** Feign forwards customer's Bearer token — audit trail ties to customer. **M2M client_credentials:** PaymentOrchestrator gets service token for debit/release when no user session at Kafka consumer. Mixing them wrong = auth bugs or expired user token mid-saga.

---

## Q: localStorage tokens (Streamflix gap)

### Answer

Storing access+refresh in localStorage exposes tokens to XSS. Production: access token in memory, refresh in HttpOnly Secure SameSite cookie. Streamflix documents gap D1 — mention proactively in interviews.

---

# Interview questions
