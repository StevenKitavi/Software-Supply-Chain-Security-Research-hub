# Security Policy

## Scope

This repository contains **research documentation** and **example code** for educational purposes.
All experiments are conducted in isolated, self-owned environments. No production systems, real
third-party infrastructure, or unauthorized targets are tested.

## Responsible Disclosure

If you identify a security concern related to the content or scripts in this repository
(e.g., an experiment script that could be misused):

1. **Do not** open a public GitHub issue.
2. Email: [your-email@example.com] with subject: `[SECURITY] Software-Supply-Chain-Research-Hub`
3. Include: description of the concern, affected file(s), and suggested fix.
4. Expect acknowledgement within **72 hours** and a resolution plan within **14 days**.

## Exploit Code Policy

Any proof-of-concept (PoC) code in `/experiments/` is:
- Scoped to demonstration in a controlled, isolated environment only
- Not weaponized or ready-to-deploy against production systems
- Accompanied by mitigation guidance in the corresponding `/mitigations/` document

## Supported Versions

| Version | Supported |
|---------|-----------|
| 0.1.x   | ✅ Yes    |

## References

- [OWASP Responsible Disclosure](https://cheatsheetseries.owasp.org/cheatsheets/Vulnerability_Disclosure_Cheat_Sheet.html)
- [coordinated vulnerability disclosure — CISA](https://www.cisa.gov/coordinated-vulnerability-disclosure-process)
