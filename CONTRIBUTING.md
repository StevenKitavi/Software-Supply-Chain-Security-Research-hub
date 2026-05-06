# Contributing

Thank you for your interest in this research project.

## How to Engage

This is primarily an independent research portfolio, but structured collaboration is welcome.

### Ways to Contribute

1. **Open an Issue** — Suggest a new threat to document, flag an error, or propose a new tool assessment.
2. **Submit a Pull Request** — Corrections, improved references, or new `/experiments/` scripts.
3. **Peer Review** — Comment on threat models or mitigation analysis for accuracy.

## Document Standards

### Threat write-ups (`/threats/`)
Each file must include:
- Threat summary (1–2 sentences)
- SLSA threat category mapping (with spec citation)
- Attack scenario (step-by-step)
- Prerequisites
- Detection indicators
- Mitigation pointer (link to `/mitigations/`)
- References (minimum 2 authoritative sources)
- Date added and version

### Mitigation documents (`/mitigations/`)
Each file must include:
- What it mitigates (link to `/threats/`)
- Implementation steps
- Code/config example (reproducible)
- Verification steps
- Limitations / caveats
- References

### Experiments (`/experiments/`)
- Must include a `README.md` explaining setup, steps, and expected output
- Must NOT contain credentials, tokens, or real private data
- Use environment variables or GitHub Secrets for any sensitive values
- Include a cleanup step

## Code of Conduct

Be constructive, precise, and cite your sources. No unauthorized testing recommendations.
Follow responsible disclosure guidelines if a real vulnerability is identified.
