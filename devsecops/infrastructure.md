---
layout: default
title: Infrastructure
parent: DevSecOps
nav_order: 5
permalink: /devsecops/infrastructure/
---

# Infrastructure controls

On the default branch, a second path runs beside the build. It hardens the deployment host, installs Docker, then applies a CIS-oriented Docker configuration. Deploy waits for that path as well as for image verification. Host jobs use a dedicated SSH user and key stored as GitHub Actions secrets. They are not part of pull-request runs.

## Linux baseline

`infrastructure-hardening.yml` installs Ansible on the runner, writes an inventory for the deployment server, and applies two playbooks:

- **Fail2ban** (`Infrastructure/Ansible/fail2ban.yml`) installs Fail2ban and enables an SSH jail so repeated authentication failures are banned.
- **OS hardening** (`Infrastructure/Ansible/ansible-hardening.yml`) applies the `devsec.hardening.os_hardening` role. The workflow installs the `devsec.hardening` collection first.

This is a baseline for the host that will run the container. It does not patch the application.

## Docker install, then CIS

The host path is ordered:

1. **Docker install** (`docker-install.yml`, playbook `install-docker-pure.yml`) installs Docker without the CIS profile. An optional InSpec run of `dev-sec/cis-docker-benchmark` records the pre-hardening result.
2. **Docker CIS harden** (`docker-cis-harden.yml`, playbook `harden-docker-cis.yml`) then tightens the daemon: inter-container communication disabled, no new privileges, live restore, userland proxy off, iptables managed by Docker, and root-owned daemon configuration. A follow-up InSpec scan writes HTML and JSON artifacts so the before and after can be compared.

User namespace remapping is a workflow input and defaults off. Turn it on only when the host's user mapping is already planned. It changes which host users own container files.

## Active Directory hardening

`Infrastructure/Ansible/ad-hardening.yml` is a separate Windows playbook. It creates a Group Policy object that:

- disables LLMNR and NetBIOS name resolution
- requires SMB signing on the client and the server
- prefers IPv4 over IPv6
- requires LDAP signing and always-on LDAP channel binding
- restricts anonymous SAM and share enumeration

The playbook links that GPO to a domain distinguished name that must be changed before use. It targets domain controllers. SMB signing required will break legacy clients that cannot sign. Pilot it before linking the GPO broadly.

## Deploy

Stage 9 is a deployment environment gate. It runs only after Trivy image scan, Syft, signature and provenance verification, OS hardening, Docker install, and Docker CIS have all succeeded. The job records that those gates passed. It does not skip them when one is red.
