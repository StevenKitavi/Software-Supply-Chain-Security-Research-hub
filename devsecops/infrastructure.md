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

The OS playbook is the dev-sec role. Fail2ban is a separate playbook with an SSH jail: repeated authentication failures are banned for a long window after a short observation period.

```yaml
- name: Playbook to harden Linux OS - Baseline.
  hosts: prod
  roles:
    - name: devsec.hardening.os_hardening
```

{% raw %}
```yaml
- name: Configure SSH Jail
  ansible.builtin.copy:
    dest: /etc/fail2ban/jail.d/ssh.conf
    content: |
      [sshd]
      enabled = true
      port = ssh
      maxretry = {{ ssh_max_retry }}
      findtime = {{ ssh_find_time }}
      bantime = {{ ssh_ban_time }}
```
{% endraw %}

The workflow installs the `devsec.hardening` collection on the runner, then runs both playbooks against an inventory built from the deployment-server secret. Pull requests do not run this job.

## Docker install, then CIS

`harden-docker-cis.yml` writes a daemon config that turns off inter-container communication and the userland proxy, sets no-new-privileges, and keeps live restore on. InSpec then runs `dev-sec/cis-docker-benchmark` and uploads the HTML and JSON reports. The install job can run the same benchmark first, so the two artifacts are a before and after.

```yaml
docker_daemon_config:
  icc: false
  "live-restore": true
  "userland-proxy": false
  "no-new-privileges": true
  iptables: true
```

User namespace remapping is an input and defaults off. Enable it only when the host user mapping is already planned.

## Active Directory hardening

`ad-hardening.yml` creates one Group Policy object. The settings are defensive network and directory controls: LLMNR and NetBIOS name resolution off, SMB signing required on client and server, IPv4 preferred, LDAP signing required, LDAP channel binding always, and anonymous SAM and share enumeration restricted. The playbook links that GPO to a domain name that has to be changed before use. SMB signing required will break clients that cannot sign, so the GPO belongs on a pilot OU first.

## Deploy

Stage 9 is a deployment environment gate. It runs only after Trivy image scan, Syft, signature and provenance verification, OS hardening, Docker install, and Docker CIS have all succeeded. The job records that those gates passed. It does not skip them when one is red.
