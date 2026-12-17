---
docs_section: "kubernetes"
nav_exclude: true
layout: "default"
title: "Securing Kubernetes Hosts"
parent: "Kubernetes Security"
nav_order: 1
permalink: "/kubernetes-security/securing-hosts/"
---
# Securing Kubernetes Hosts

Kubernetes can be deployed via multiple options, including Bare Metal, on-premise and in the Public cloud (Custom Kubernetes built on VMs or via a Managed service).

Kubernetes' nature of being Highly Customizable is also its greatest weakness when it comes to security.

Kubernetes does not ship secure by default, therefore, users must turn on certain functionality to secure their Kubernetes Cluster.

Platform engineers & Platform Security Engineers should know about all potential attack vectors and vulnerabilities poor configuration can lead into.

## Hardening the Underlying hosts checklist

- Operating system provisioning and upgrades
- Host hardening
- Patch management
- Configuration management practices
- Essential firewall rules required
- Data center environment controls

These measures form the foundation of a secure cluster and should be applied before or in conjunction with Kubernetes-specific controls.

The Recommendations align with established practices from the OWASP Kubernetes Security Cheat Sheet, CIS Benchmarks for Linux and Kubernetes, and official Kubernetes networking documentation.

## 1. Installing the Latest Operating System Version and Upgrading Existing Hosts

### Objective

Deploy new hosts on a current, supported operating system release and establish a controlled process for upgrading existing hosts with minimal impact to cluster availability.

### Supported approaches

Prefer long-term support (LTS) or enterprise-supported releases (Ubuntu LTS, Rocky Linux, RHEL, or equivalent).

Use minimal server images to reduce the attack surface.

Prefer node replacement over in-place major upgrades when practical.

### Guide: Provisioning new hosts

#### Method A – Node replacement (preferred for major upgrades)

- Provision new nodes with the target OS version and required Kubernetes components.
- Join the new nodes to the cluster and verify they reach the Ready state.
- Cordon and drain the old nodes.
- Validate workload migration and capacity.
- Remove the old nodes from the cluster and decommission them.

#### Method B – In-place upgrade (suitable for minor/patch updates)

Prerequisites: Ensure sufficient cluster capacity, PodDisruptionBudgets on critical workloads, and tested etcd backups.

- Identify the target node and confirm cluster health.
- Cordon the node:

```bash
kubectl cordon <node-name>
```

- Drain the node:

```bash
kubectl drain <node-name> --ignore-daemonsets --delete-emptydir-data --grace-period=120 --timeout=300s
```

- Perform the OS upgrade using the distribution’s supported method and reboot if required.
- Confirm that the kubelet, container runtime, and CNI are healthy.
- Verify the node reports Ready:

```bash
kubectl get node <node-name>
```

- Uncordon the node:

```bash
kubectl uncordon <node-name>
```

- Repeat for remaining nodes, one at a time or in controlled batches. Upgrade control-plane nodes before workers.

### Verification and rollback

- Confirm all nodes are Ready and workloads are healthy after each change.
- Maintain etcd snapshots and configuration backups.
- For failed upgrades, restore from a previous image or rejoin a replacement node.
- Schedule upgrades outside peak periods and communicate maintenance windows.

## 2. Hardening the Underlying Host Operating System

### Objective

Reduce the attack surface of Kubernetes nodes by applying a consistent, auditable security baseline aligned with CIS Linux Benchmarks (Level 1) while preserving required Kubernetes functionality.

### OS Hardening Checklist

- **Filesystem:** Separate partitions where feasible; apply nodev, nosuid, and noexec to temporary and shared mounts; disable unused filesystem modules.
- **Kernel parameters:** Restrict source routing, redirects, and related vectors; enable SYN cookies and reverse-path filtering; set appropriate kernel.kptr_restrict and kernel.dmesg_restrict values. Enable IP forwarding required by Kubernetes.
- **Services:** Disable and mask unnecessary services.
- **SSH:** Disable root login and password authentication; enforce key-based access and connection limits.
- **Authentication:** Enforce strong password policies and account lockout.
- **Access controls:** Enable SELinux (Enforcing) or AppArmor; restrict sudo; set restrictive file permissions.
- **Logging and integrity:** Enable and configure auditd; centralize logs; maintain time synchronization.
- **Packages:** Remove unused software and enable controlled security updates.
- **Additional:** Restrict core dumps, set a secure umask, and protect the bootloader where applicable.

### Compliance As Code: Auditing your Hosts against the OS Hardening Checklist

You can use a Compliance Auditing tool like Chef Inspec to audit your Infrastructure against a developed OS hardening checklist which can evolve with time as a result of continued collaboration with Infrastructure teams.

In this guide we’ll use a Sample Chef Inspec Cookbook to audit the Underlying hosts against the OS hardening Checklist prior to implementing them using Github Actions as a Sample. Ensure to get a working Commercial Chef Inspec License and configure Server Authentication on Github, Preferable using Public Private Key Pair.

### Guide: Auditing Kubernetes Hosts with a Chef InSpec Profile Prior to Hardening

This guide describes how to create and use a Chef InSpec profile to assess compliance of Kubernetes nodes against the operating system hardening checklist. The profile provides a measurable baseline before applying the Ansible hardening playbook. It also includes a GitHub Actions workflow for automated execution.

InSpec is a compliance-as-code framework that expresses security controls in a human-readable Ruby DSL. Controls produce clear pass/fail results and can be version-controlled alongside infrastructure code.

#### Prerequisites

- Chef InSpec installed on a control machine or CI runner (`curl https://omnitruck.chef.io/install.sh | sudo bash -s -- -P inspec` or the platform package).
- SSH access from the control machine/CI runner to target hosts (key-based authentication recommended).
- Inventory of target hosts (Ansible inventory, static list, or dynamic source).
- Ruby 3.x (bundled with modern InSpec distributions).

#### Profile Structure

Create a directory for the profile:

```bash
inspec init profile k8s-host-hardening
cd k8s-host-hardening
# Validate the Chef Inspec Profile
inspec check k8s-host-hardening
```

Typical Chef Inspec layout:

```text
k8s-host-hardening/
├── inspec.yml
├── controls/
│   ├── filesystem.rb
│   ├── kernel.rb
│   ├── services.rb
│   ├── ssh.rb
│   ├── authentication.rb
│   ├── access_controls.rb
│   ├── logging.rb
│   ├── packages.rb
│   └── additional.rb
└── README.md
```

- `inspec.yml` includes the profile description (required)
- `controls` is the directory in which all tests are located (required)
- `libraries` is the directory in which all Chef InSpec resource extensions are located (optional)
- `files` is the directory with additional files that a profile can access (optional)
- `README.md` should be used to explain the profile, its scope, and usage

Using your IDE of choice add the Inspec Auditing controls.

#### Profile Metadata (inspec.yml)

```yaml
name: k8s-host-hardening
title: Kubernetes Host OS Hardening Baseline
maintainer: Your Team
copyright: Your Organization
copyright_email: security@example.com
license: Apache-2.0
summary: Audits Kubernetes node hosts against the OS hardening checklist prior to Ansible remediation.
version: 1.0.0
supports:
  - platform-family: linux
depends: []
```

#### Add the Controls Aligned to the Checklist

The following controls map directly to the checklist items and the corresponding Ansible tasks. Expand each file with additional checks as needed. All controls use the InSpec describe resource model.

`controls/filesystem.rb` (unused filesystem modules and mount options):

```ruby
title 'Filesystem configuration'

control 'fs-unused-modules' do
  impact 1.0
  title 'Disable unused filesystem modules'
  desc 'Unused filesystem modules must be disabled to reduce the attack surface.'

  %w[cramfs freevxfs jffs2 hfs hfsplus squashfs udf].each do |fs|
    describe kernel_module(fs) do
      it { should_not be_loaded }
      it { should be_disabled }
    end
  end
end

control 'fs-tmp-mount-options' do
  impact 1.0
  title '/tmp mount options'
  desc 'Temporary mounts must use nodev, nosuid, and noexec where feasible.'

  describe mount('/tmp') do
    its('options') { should include 'nodev' }
    its('options') { should include 'nosuid' }
    its('options') { should include 'noexec' }
  end
end
```

`controls/kernel.rb` (sysctl parameters, including Kubernetes-required IP forwarding):

```ruby
title 'Kernel parameters'

control 'kernel-sysctl-hardening' do
  impact 1.0
  title 'Security-related sysctl settings'
  desc 'Kernel parameters must restrict source routing and redirects while enabling required Kubernetes settings.'

  describe kernel_parameter('net.ipv4.ip_forward') do
    its('value') { should eq 1 }
  end

  describe kernel_parameter('net.ipv4.conf.all.accept_source_route') do
    its('value') { should eq 0 }
  end

  describe kernel_parameter('net.ipv4.conf.all.accept_redirects') do
    its('value') { should eq 0 }
  end

  describe kernel_parameter('net.ipv4.conf.all.send_redirects') do
    its('value') { should eq 0 }
  end

  describe kernel_parameter('net.ipv4.tcp_syncookies') do
    its('value') { should eq 1 }
  end

  describe kernel_parameter('kernel.kptr_restrict') do
    its('value') { should eq 2 }
  end

  describe kernel_parameter('kernel.dmesg_restrict') do
    its('value') { should eq 1 }
  end

  describe kernel_parameter('fs.protected_hardlinks') do
    its('value') { should eq 1 }
  end

  describe kernel_parameter('fs.protected_symlinks') do
    its('value') { should eq 1 }
  end
end
```

`controls/services.rb`:

```ruby
title 'Unnecessary services'

control 'services-disabled' do
  impact 1.0
  title 'Unnecessary services disabled and masked'
  desc 'Services not required on Kubernetes nodes must be stopped, disabled, and masked.'

  %w[avahi-daemon cups rpcbind].each do |svc|
    describe service(svc) do
      it { should_not be_running }
      it { should_not be_enabled }
    end
  end
end
```

`controls/ssh.rb`:

```ruby
title 'SSH configuration'

control 'ssh-hardening' do
  impact 1.0
  title 'SSH daemon hardening'
  desc 'Root login and password authentication must be disabled; connection limits must be enforced.'

  describe sshd_config do
    its('PermitRootLogin') { should cmp 'no' }
    its('PasswordAuthentication') { should cmp 'no' }
    its('MaxAuthTries') { should cmp 4 }
  end
end
```

`controls/logging.rb` (auditd):

```ruby
title 'Logging and integrity'

control 'auditd-enabled' do
  impact 1.0
  title 'auditd installed and running'
  desc 'The audit daemon must be installed, enabled, and running.'

  describe package('auditd') do
    it { should be_installed }
  end

  describe service('auditd') do
    it { should be_enabled }
    it { should be_running }
  end
end
```

`controls/authentication.rb`:

```ruby
title 'Authentication and password policy'

control 'auth-password-policy' do
  impact 1.0
  title 'Strong password policy and account lockout'
  desc 'Password length, complexity, history, and lockout settings must be enforced.'

  describe login_defs do
    its('PASS_MAX_DAYS') { should cmp <= 90 }
    its('PASS_MIN_DAYS') { should cmp >= 1 }
    its('PASS_MIN_LEN') { should cmp >= 14 }
    its('PASS_WARN_AGE') { should cmp >= 7 }
  end

  describe file('/etc/security/pwquality.conf') do
    it { should exist }
    its('content') { should match(/^minlen\s*=\s*14/) }
    its('content') { should match(/^dcredit\s*=\s*-1/) }
    its('content') { should match(/^ucredit\s*=\s*-1/) }
    its('content') { should match(/^lcredit\s*=\s*-1/) }
    its('content') { should match(/^ocredit\s*=\s*-1/) }
    its('content') { should match(/^retry\s*=\s*3/) }
  end

  # Account lockout (pam_faillock or pam_tally2)
  describe file('/etc/pam.d/common-auth') do
    its('content') { should match(/pam_faillock\.so/) }
  end

  describe file('/etc/security/faillock.conf') do
    it { should exist }
    its('content') { should match(/^deny\s*=\s*[1-5]/) }
    its('content') { should match(/^unlock_time\s*=\s*[0-9]+/) }
  end
end
```

`controls/access_controls.rb`:

```ruby
title 'Access controls'

control 'access-selinux-apparmor' do
  impact 1.0
  title 'Mandatory access control enabled'
  desc 'SELinux must be in Enforcing mode or AppArmor must be enabled and loaded.'

  if os.family == 'redhat'
    describe selinux do
      it { should be_enforcing }
      it { should be_installed }
    end
  else
    describe command('aa-status --enabled') do
      its('exit_status') { should eq 0 }
    end
    describe command('aa-status') do
      its('stdout') { should match(/apparmor module is loaded/) }
    end
  end
end

control 'access-sudo-restricted' do
  impact 1.0
  title 'Sudo configuration restricted'
  desc 'Sudo must require a password and must not allow NOPASSWD for general use.'

  describe file('/etc/sudoers') do
    its('content') { should_not match(/NOPASSWD:\s*ALL/) }
    its('content') { should match(/Defaults\s+requiretty|Defaults\s+!visiblepw/) }
  end

  describe file('/etc/sudoers.d') do
    it { should be_directory }
    it { should be_owned_by 'root' }
    its('mode') { should cmp '0750' }
  end
end

control 'access-critical-file-permissions' do
  impact 1.0
  title 'Restrictive permissions on critical files'
  desc 'Shadow, SSH, and other sensitive files must have restrictive ownership and permissions.'

  describe file('/etc/shadow') do
    it { should exist }
    it { should be_owned_by 'root' }
    its('mode') { should cmp '0640' }
  end

  describe file('/etc/gshadow') do
    it { should be_owned_by 'root' }
    its('mode') { should cmp '0640' }
  end

  describe file('/etc/ssh/sshd_config') do
    it { should be_owned_by 'root' }
    its('mode') { should cmp '0600' }
  end

  describe directory('/root/.ssh') do
    it { should be_owned_by 'root' }
    its('mode') { should cmp '0700' }
  end
end
```

`controls/packages.rb`:

```ruby
title 'Package management'

control 'packages-unnecessary-removed' do
  impact 0.7
  title 'Known unnecessary packages are not installed'
  desc 'Packages that expand the attack surface and are not required on Kubernetes nodes must be absent.'

  %w[telnet rsh-server rsh ypbind ypserv tftp tftp-server talk talk-server xinetd].each do |pkg|
    describe package(pkg) do
      it { should_not be_installed }
    end
  end
end

control 'packages-automatic-security-updates' do
  impact 0.8
  title 'Controlled automatic security updates configured'
  desc 'A mechanism for automatic security updates must be present and enabled.'

  if os.family == 'debian'
    describe package('unattended-upgrades') do
      it { should be_installed }
    end
    describe file('/etc/apt/apt.conf.d/20auto-upgrades') do
      its('content') { should match(/APT::Periodic::Update-Package-Lists\s+"1"/) }
      its('content') { should match(/APT::Periodic::Unattended-Upgrade\s+"1"/) }
    end
  elsif os.family == 'redhat'
    describe package('dnf-automatic') do
      it { should be_installed }
    end
    describe service('dnf-automatic.timer') do
      it { should be_enabled }
      it { should be_running }
    end
  end
end
```

`controls/additional.rb`:

```ruby
title 'Additional hardening controls'

control 'additional-core-dumps-restricted' do
  impact 0.8
  title 'Core dumps restricted'
  desc 'Core dumps must be disabled or tightly restricted to prevent information leakage.'

  describe file('/etc/security/limits.conf') do
    its('content') { should match(/\*\s+hard\s+core\s+0/) }
  end

  describe kernel_parameter('fs.suid_dumpable') do
    its('value') { should eq 0 }
  end
end

control 'additional-secure-umask' do
  impact 0.7
  title 'Secure default umask'
  desc 'The system-wide umask must be set to a restrictive value.'

  describe file('/etc/login.defs') do
    its('content') { should match(/^UMASK\s+027/) }
  end

  describe file('/etc/profile') do
    its('content') { should match(/umask\s+027/) }
  end
end

control 'additional-bootloader-password' do
  impact 0.9
  title 'Bootloader password protection'
  desc 'The bootloader must be protected by a password where supported.'

  if file('/etc/grub.d/40_custom').exist? || file('/boot/grub2/user.cfg').exist?
    describe file('/boot/grub2/user.cfg') do
      it { should exist }
      its('content') { should match(/GRUB2_PASSWORD|password_pbkdf2/) }
    end
  elsif file('/etc/default/grub').exist?
    describe file('/etc/default/grub') do
      its('content') { should match(/GRUB_PASSWORD|password/) }
    end
  end
end
```

More about compliance as Code and Auditing against Well Known Standards like CIS will be found under Compliance as Code Section - Coming soon.

Once the Auditing checklist has been defined, run the tool to audit. This will be done via a Github Actions workflow to ensure Compliance auditing has been automated and can be used on new hosts. The controls will also be added as code on Github or Gitlab for version control and change management.

This can also be run as a single job as below on a Host with Chef Inspec Installed:

```bash
inspec exec k8s-host-hardening -t ssh://user@node.example.com
```

Once the Profile is Pushed to Github, continue to automate the process using a Github Actions Workflow as shown below.

#### Updated GitHub Actions Workflow (InSpec Profile in a Separate Git Repository)

The workflow clones the repository containing the Profile first, then proceeds with validation and execution.

Create the file `.github/workflows/inspec-k8s-host-audit.yml`:

```yaml
name: InSpec Kubernetes Host Hardening Audit

on:
  workflow_dispatch:
  schedule:
    - cron: '0 6 * * 1'   # Every Monday at 06:00 UTC
  pull_request:
  push:
    branches:
      - main

jobs:
  audit:
    name: Audit ${{ matrix.host }}
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        host: ${{ fromJson(secrets.K8S_NODES) }}   # JSON array of hostnames or IPs

    steps:
      - name: Checkout current repository (optional)
        uses: actions/checkout@v4

      - name: Clone InSpec profile repository
        run: |
          git clone --depth 1 ${{ secrets.INSPEC_PROFILE_REPO }} k8s-host-hardening
          # Optional: checkout a specific branch or tag
          # git -C k8s-host-hardening checkout ${{ secrets.INSPEC_PROFILE_REF || 'main' }}

      - name: Install Chef InSpec
        run: |
          curl https://omnitruck.chef.io/install.sh | sudo bash -s -- -P inspec
          inspec version

      - name: Prepare SSH configuration
        env:
          SSH_PRIVATE_KEY: ${{ secrets.SSH_PRIVATE_KEY }}
          SSH_USER: ${{ secrets.SSH_USER }}
        run: |
          mkdir -p ~/.ssh
          echo "$SSH_PRIVATE_KEY" > ~/.ssh/id_rsa
          chmod 600 ~/.ssh/id_rsa
          ssh-keyscan -H ${{ matrix.host }} >> ~/.ssh/known_hosts 2>/dev/null || true
          cat >> ~/.ssh/config <<EOF
          Host ${{ matrix.host }}
            User $SSH_USER
            IdentityFile ~/.ssh/id_rsa
            StrictHostKeyChecking accept-new
          EOF
          chmod 600 ~/.ssh/config

      - name: Validate InSpec profile
        run: inspec check k8s-host-hardening

      - name: Execute InSpec profile
        id: inspec
        run: |
          inspec exec k8s-host-hardening \
            -t ssh://${{ secrets.SSH_USER }}@${{ matrix.host }} \
            --reporter cli \
            --reporter junit:inspec-results-${{ matrix.host }}.xml \
            --reporter json:inspec-results-${{ matrix.host }}.json \
            --no-color \
            --chef-license accept
        continue-on-error: true

      - name: Upload InSpec results
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: inspec-results-${{ matrix.host }}
          path: |
            inspec-results-${{ matrix.host }}.xml
            inspec-results-${{ matrix.host }}.json
          retention-days: 30

      - name: Fail job if controls failed
        if: steps.inspec.outcome == 'failure'
        run: |
          echo "InSpec profile reported failed controls on ${{ matrix.host }}"
          exit 1
```

For pre-existing Public Private Key pair ensure they are added on Github as Environment variables.

#### Required Repository Secrets

| Secret | Description | Example |
| --- | --- | --- |
| `INSPEC_PROFILE_REPO` | Clone URL of the InSpec profile repository | `https://github.com/org/k8s-host-hardening.git` or an SSH URL |
| `K8S_NODES` | JSON array of target hostnames or IP addresses | `["node1.example.com","node2.example.com"]` |
| `SSH_PRIVATE_KEY` | Private key the workflow uses to reach the hosts | Contents of the key pair added as an environment variable |
| `SSH_USER` | SSH user on the target hosts | `user` |

#### Notes

The workflow clones the profile into a local directory named `k8s-host-hardening` so the rest of the steps remain unchanged.

If the profile repository is private, use an SSH clone URL and ensure the runner has access, or use a personal access token in the HTTPS URL stored as a secret.

The optional checkout of the current repository is retained in case you later want to store results or additional scripts alongside the workflow.

Results are uploaded as artifacts for each host and retained for 30 days.

This version ensures the InSpec profile is cloned from its dedicated repository before any validation or execution steps run.

### Guide: Applying OS hardening with Ansible

Use an Ansible playbook as a starting baseline. Below is an example but you can Expand it with distribution-specific roles (for example, ansible-lockdown or devsec.hardening collections) for full CIS coverage. Always test in a non-production environment first.

Running complex playbooks requires some trial and error so learn about some of the abilities that Ansible gives you to ensure successful execution. You can validate your tasks with “dry run” playbooks, use the start-at-task and step mode options to efficiently troubleshoot playbooks. You can also use Ansible debugger to correct tasks during execution. Ansible also offers flexibility with asynchronous playbook execution and tags that let you run specific parts of your playbook.

```yaml
---
- name: Apply baseline OS hardening to Kubernetes nodes
  hosts: k8s_nodes
  become: true
  gather_facts: true
  serial: 1

  tasks:
    - name: Disable unused filesystem modules
      ansible.builtin.copy:
        dest: /etc/modprobe.d/disable-unused-filesystems.conf
        content: |
          install cramfs /bin/true
          install freevxfs /bin/true
          install jffs2 /bin/true
          install hfs /bin/true
          install hfsplus /bin/true
          install squashfs /bin/true
          install udf /bin/true
        mode: "0644"

    - name: Apply Kubernetes-aware sysctl settings
      ansible.posix.sysctl:
        name: "{{ item.name }}"
        value: "{{ item.value }}"
        state: present
        sysctl_set: true
        reload: true
      loop:
        - { name: "net.ipv4.ip_forward", value: "1" }
        - { name: "net.ipv4.conf.all.accept_source_route", value: "0" }
        - { name: "net.ipv4.conf.all.accept_redirects", value: "0" }
        - { name: "net.ipv4.conf.all.send_redirects", value: "0" }
        - { name: "net.ipv4.tcp_syncookies", value: "1" }
        - { name: "kernel.kptr_restrict", value: "2" }
        - { name: "kernel.dmesg_restrict", value: "1" }
        - { name: "fs.protected_hardlinks", value: "1" }
        - { name: "fs.protected_symlinks", value: "1" }

    - name: Disable and mask unnecessary services
      ansible.builtin.systemd:
        name: "{{ item }}"
        state: stopped
        enabled: false
        masked: true
      loop:
        - avahi-daemon
        - cups
        - rpcbind
      ignore_errors: true

    - name: Harden SSH configuration
      ansible.builtin.lineinfile:
        path: /etc/ssh/sshd_config
        regexp: "{{ item.regexp }}"
        line: "{{ item.line }}"
        state: present
      loop:
        - { regexp: "^PermitRootLogin", line: "PermitRootLogin no" }
        - { regexp: "^PasswordAuthentication", line: "PasswordAuthentication no" }
        - { regexp: "^MaxAuthTries", line: "MaxAuthTries 4" }
      notify: Restart sshd

    - name: Ensure auditd is installed and enabled
      ansible.builtin.package:
        name: auditd
        state: present
      when: ansible_os_family in ["RedHat", "Debian"]

    - name: Start and enable auditd
      ansible.builtin.systemd:
        name: auditd
        state: started
        enabled: true

  handlers:
    - name: Restart sshd
      ansible.builtin.systemd:
        name: "{{ 'sshd' if ansible_os_family == 'RedHat' else 'ssh' }}"
        state: restarted
```

### Verification Checklist

- Run the playbook in check mode first.

Running complex playbooks requires some trial and error so learn about some of the abilities that Ansible gives you to ensure successful execution. You can validate your tasks with “dry run” playbooks, use the start-at-task and step mode options to efficiently troubleshoot playbooks. You can also use Ansible debugger to correct tasks during execution. Ansible also offers flexibility with asynchronous playbook execution and tags that let you run specific parts of your playbook.

- Confirm Kubernetes node and pod communication remains functional.
- Execute kube-bench for Kubernetes-specific CIS controls after OS hardening and Audit with Chef Inspec Kubernetes Cook book.

## 3. Implementing Patch Management

### Objective

Apply security and stability updates to operating system packages, the kernel, the container runtime, and Kubernetes components in a controlled, repeatable manner.

### Guide: Rolling patch process

- Define maintenance windows and ensure PodDisruptionBudgets protect critical workloads.
- Cordon and drain the target node.
- Apply updates via the distribution package manager.
- Reboot if a kernel or critical update requires it.
- Confirm the node returns to Ready status.
- Uncordon the node and proceed to the next node.

Ansible playbook for rolling patching (Debian/Ubuntu example):

```yaml
---
- name: Perform rolling OS patching on Kubernetes nodes
  hosts: k8s_nodes
  become: true
  serial: 1

  pre_tasks:
    - name: Cordon the node
      ansible.builtin.command: kubectl cordon {{ inventory_hostname }}
      delegate_to: localhost

    - name: Drain the node
      ansible.builtin.command: >
        kubectl drain {{ inventory_hostname }}
        --ignore-daemonsets --delete-emptydir-data
        --grace-period=90 --timeout=300s
      delegate_to: localhost

  tasks:
    - name: Update package cache and apply updates
      ansible.builtin.apt:
        update_cache: true
        upgrade: safe
        autoremove: true
        autoclean: true

    - name: Check whether a reboot is required
      ansible.builtin.stat:
        path: /var/run/reboot-required
      register: reboot_flag

    - name: Reboot if required
      ansible.builtin.reboot:
        reboot_timeout: 300
        post_reboot_delay: 30
      when: reboot_flag.stat.exists

  post_tasks:
    - name: Wait for node to become Ready
      ansible.builtin.command: >
        kubectl wait --for=condition=Ready node/{{ inventory_hostname }} --timeout=300s
      delegate_to: localhost
      retries: 5
      delay: 10

    - name: Uncordon the node
      ansible.builtin.command: kubectl uncordon {{ inventory_hostname }}
      delegate_to: localhost
```

Adapt the package module for other distributions. Combine with vulnerability scanning tools and maintain a record of applied updates.

## 4. Leveraging Idempotency via Configuration Management

### Objective

Use a configuration management system to define, enforce, and continuously maintain the desired security state of Kubernetes hosts.

### Advantages of idempotent configuration management

- Changes are applied only when the current state differs from the declared state.
- Repeated execution is safe and corrects configuration drift.
- Configurations are version-controlled and auditable.
- Enforcement can be scheduled or triggered automatically.
- Human error and inconsistent manual changes are reduced.

### Recommended automation scope with Ansible

- Operating system baseline (sysctl, kernel modules, mounts, disabled services).
- SSH hardening, firewall rules, auditd configuration, and time synchronization.
- Package management and security updates.
- Kubernetes node prerequisites and component configuration.
- Compliance verification and reporting.
- Differentiation of control-plane and worker node groups through inventory.
- Run playbooks regularly in check mode for auditing, then enforce the desired state. Store playbooks and roles in version control and integrate with approval workflows where required.

## 5. Implementing Essential Firewall Rules

### Objective

Restrict inbound traffic to only the ports and sources required for Kubernetes operation and authorized administration.

Kubernetes components use well-defined ports. A default-deny inbound policy should be enforced at the host firewall, with explicit allow rules for trusted sources only.

### Essential ports (default values)

- **Control plane:** TCP 6443 (API server), 2379–2380 (etcd), 10250 (kubelet), 10257 (controller-manager), 10259 (scheduler).
- **Worker nodes:** TCP 10250 (kubelet), 10256 (kube-proxy), 30000–32767 (NodePort).
- Additional ports may be required by the chosen CNI (for example, VXLAN) and must be documented.

### Guide: Configuring host firewall rules with Ansible (firewalld example)

```yaml
---
- name: Configure essential firewall rules for Kubernetes nodes
  hosts: k8s_nodes
  become: true

  vars:
    management_sources:
      - "10.0.0.0/8"          # Example management/bastion range
    pod_network: "10.244.0.0/16"
    service_network: "10.96.0.0/12"

  tasks:
    - name: Install and enable firewalld
      ansible.builtin.package:
        name: firewalld
        state: present
      when: ansible_os_family == "RedHat"

    - name: Start and enable firewalld
      ansible.builtin.systemd:
        name: firewalld
        state: started
        enabled: true

    - name: Allow SSH from management networks
      ansible.posix.firewalld:
        rich_rule: "rule family=ipv4 source address={{ item }} port port=22 protocol=tcp accept"
        permanent: true
        state: enabled
        immediate: true
      loop: "{{ management_sources }}"

    - name: Allow required Kubernetes ports
      ansible.posix.firewalld:
        port: "{{ item }}"
        permanent: true
        state: enabled
        immediate: true
      loop:
        - "6443/tcp"
        - "2379-2380/tcp"
        - "10250/tcp"
        - "10256/tcp"
        - "10257/tcp"
        - "10259/tcp"
        - "30000-32767/tcp"
        - "30000-32767/udp"

    - name: Allow cluster internal networks
      ansible.posix.firewalld:
        rich_rule: "rule family=ipv4 source address={{ item }} accept"
        permanent: true
        state: enabled
        immediate: true
      loop:
        - "{{ pod_network }}"
        - "{{ service_network }}"

    - name: Reload firewalld
      ansible.builtin.command: firewall-cmd --reload
```

### Verification

- Test API server reachability, pod-to-pod communication, and NodePort access from expected sources only.
- Confirm that unauthorized external access is blocked.
- Complement host firewall rules with Kubernetes NetworkPolicies.

## 6. Securing the Data Center Environment

### Objective

Apply controls at the facility, network, and storage layers that protect the Kubernetes infrastructure beyond individual host configuration.

### Network Security Checklist

- Segment management, control-plane, worker, and storage traffic using VLANs or equivalent isolation.
- Restrict the Kubernetes API server, etcd, and kubelet endpoints to trusted networks; avoid public exposure.
- Implement default-deny NetworkPolicies enforced by a capable CNI.
- Encrypt traffic in transit (TLS for components; CNI encryption or service mesh mTLS for sensitive workloads).
- Protect cloud metadata endpoints where applicable.
- Maintain network device hardening, logging, and monitoring.
- Use bastion hosts or privileged access management for administrative access.

### Storage Security Checklist

- Enable encryption at rest for etcd and persistent volumes.
- Restrict etcd access to authenticated API servers only (mutual TLS and firewall rules).
- Apply least-privilege access and encryption on external storage systems and CSI drivers.
- Maintain encrypted, tested backups with offsite or air-gapped copies.
- Audit storage access and monitor for anomalous activity.
- Use appropriate StorageClasses and access modes for PersistentVolumes.

### Host Security Checklist (data center context)

- Enforce physical access controls to server rooms and racks.
- Use secure boot and integrity monitoring where supported.
- Apply the operating system baseline and automated patching described above.
- Centralize identity with multi-factor authentication for administrative access.
- Aggregate and monitor logs from hosts, network devices, and storage systems.
- Perform regular vulnerability and compliance scanning.
- Isolate control-plane nodes from general workloads when feasible.
- Integrate security controls into disaster recovery and business continuity plans.

### Implementation notes

Apply controls in layers. Begin with host baseline and firewall rules, then extend to network segmentation, storage encryption, and physical controls. Document exceptions, test changes in non-production environments, and maintain rollback procedures. For managed Kubernetes services, the provider typically handles significant portions of control-plane and host base security; focus additional effort on workload policies, network policies, and access controls.

This documentation provides a practical foundation. Adapt the checklists and playbooks to the specific operating system, Kubernetes distribution, and organizational requirements. Regular review against updated CIS Benchmarks and Kubernetes releases is recommended.
