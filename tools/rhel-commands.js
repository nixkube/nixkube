// A command appears once here. Resolve release-specific rows before rendering or printing.
function rhelCommands(version) {
  const legacy = version === 6;
  const modern = version >= 8;
  const pkg = modern ? 'dnf' : 'yum';
  const service = legacy ? 'service SERVICE status' : 'systemctl status SERVICE.service';
  const read = (command, description) => ({ command, description });
  const admin = (command, description) => ({ command, description, admin: true });
  const change = (command, description, admin = true) => ({ command, description, admin, action: 'Change' });
  const risk = (command, description, admin = true) => ({ command, description, admin, action: 'Risk' });

  return {
    'System information': [
      read('cat /etc/redhat-release', 'Identify the installed major and minor release.'),
      read('uname -r', 'Running kernel, which may differ from the newest installed kernel.'),
      read('uname -m', 'Machine architecture.'),
      read('uptime', 'Uptime and load averages over 1, 5 and 15 minutes.'),
      read('who -b', 'Last recorded boot time.'),
      read(legacy ? 'hostname' : 'hostnamectl status', legacy ? 'Current host name.' : 'Host identity, OS and virtualization details.'),
      read('date -u', 'Compare timestamps across hosts in UTC.')
    ],
    'File and directory operations': [
      read('ls -lah DIRECTORY', 'List hidden files, permissions and sizes.'),
      read('stat FILE', 'Inspect inode, timestamps and ownership.'),
      read('readlink -f FILE', 'Resolve a path through symbolic links.'),
      read('find DIRECTORY -xdev -type f -mtime +7 -print', 'Find older files without crossing filesystems. Large scans cost I/O.'),
      read('grep -nF -- "TEXT" FILE', 'Find literal text with line numbers.'),
      read('tail -n 100 FILE', 'Read the last 100 lines.'),
      read('sha256sum FILE', 'Calculate a checksum for comparison.'),
      change('mkdir -p DIRECTORY', 'Create missing parent directories.', false),
      change('cp -ai SOURCE DESTINATION', 'Preserve metadata and prompt before overwriting.', false),
      risk('rm -i -- FILE', 'Delete one file after confirmation. Verify the path and backup.', false)
    ],
    'Permissions and ownership': [
      read('umask', 'Default permission mask for this shell.'),
      read('namei -l FILE', 'Check traversal permissions on each parent directory (util-linux).'),
      read('getfacl FILE', 'Inspect access control entries and effective masks (acl).'),
      change('chmod 0640 FILE', 'Owner read/write, group read. Replaces existing mode bits.', false),
      change('chown USER:GROUP FILE', 'Transfer ownership. May clear special permission bits.'),
      change('setfacl -m u:USER:r-- FILE', 'Grant read access. Check the recalculated mask (acl).', false)
    ],
    'User and group management': [
      read('id USER', 'Resolve numeric IDs and supplementary groups.'),
      read('getent passwd USER', 'Look up the account through configured identity sources.'),
      read('getent group GROUP', 'Resolve a group through NSS.'),
      admin('chage -l USER', 'Inspect local password aging and expiry.'),
      admin('passwd -S USER', 'Check local password status without displaying a hash.'),
      change('groupadd GROUP', 'Create a local group.'),
      change('useradd -m USER', 'Create a local account and home directory.'),
      change('usermod -aG GROUP USER', 'Append group membership. Review access before granting it.')
    ],
    'Process management': [
      read('ps -eo pid,ppid,user,stat,comm', 'Map processes to parents and owners. D means uninterruptible sleep.'),
      read('pgrep -x PROCESS', 'Find PIDs by exact process name (procps).'),
      read('ps -L -p PID -o tid,stat,pcpu,comm', 'Inspect thread state and CPU usage.'),
      read('cat /proc/PID/limits', 'Check process limits. Other users may require admin access.'),
      admin('lsof -p PID', 'List open files and sockets (lsof).'),
      risk('kill -TERM PID', 'Request termination. Confirm the PID and service impact first.', false)
    ],
    'CPU performance': [
      read('lscpu', 'Inspect logical CPUs, cores, sockets and NUMA topology.'),
      read('top -b -n 1', 'Capture a process snapshot. Use repeated samples for trends.'),
      read('vmstat 1 5', 'Compare runnable tasks, I/O wait and steal. First sample covers time since boot.'),
      read('mpstat -P ALL 1 5', 'Spot uneven utilization across CPUs (sysstat).'),
      read('pidstat -u 1 5', 'Sample per-process CPU consumption (sysstat).'),
      read('sar -q 1 5', 'Sample run queue and load (sysstat).')
    ],
    'Memory and swap': [
      read('free -m', legacy ? 'Review MiB totals and the buffers/cache adjustment.' : 'Check available memory alongside free and cached memory.'),
      read('cat /proc/meminfo', 'Inspect dirty pages, slab usage and huge pages.'),
      read('cat /proc/swaps', 'Active swap devices, usage and priority.'),
      read('vmstat 2 6', 'Watch si and so for sustained swapping after the first line.'),
      read('ps -eo pid,comm,rss --sort=-rss | head', 'Largest resident sets in KiB. Shared pages may be counted repeatedly.'),
      admin('slabtop -o', 'Snapshot kernel object caches (procps).'),
      read('sar -W 1 5', 'Swap pages entering and leaving memory per second (sysstat).')
    ],
    'Disk and filesystem utilization': [
      read('df -hT', 'Compare filesystem types and space usage. Stale remote mounts may block.'),
      read('df -i', 'Find inode exhaustion even when bytes remain free.'),
      read('du -xsh DIRECTORY', 'Estimate local subtree usage. Can generate heavy I/O.'),
      read('cat /proc/mounts', 'Review mounted sources, targets and active options.'),
      read('lsblk -f', legacy ? 'Map devices to filesystems (updated util-linux-ng builds).' : 'Map devices to filesystems (util-linux).'),
      admin('blkid DEVICE', 'Inspect filesystem signature and UUID (util-linux).'),
      admin('lsof +L1', 'Find deleted files still held open (lsof).'),
      read('iostat -xz 1 5', 'Compare device latency and utilization after the initial report (sysstat).'),
      admin('xfs_info MOUNTPOINT', 'Inspect mounted XFS geometry (xfsprogs, where supported).'),
      risk('e2fsck -n DEVICE', 'Read-only ext check (e2fsprogs). Use only on a verified offline, unmounted volume.')
    ],
    'LVM': [
      admin('pvs -o pv_name,vg_name,pv_size,pv_free', 'Physical volume membership and free space (lvm2).'),
      admin('vgs -o vg_name,vg_size,vg_free', 'Check free space before allocating extents (lvm2).'),
      admin('lvs -a -o lv_name,vg_name,lv_size,lv_attr,devices', 'Trace logical volumes to backing devices (lvm2).'),
      admin('lvdisplay -m /dev/VG/LV', 'Review segment mapping (lvm2).'),
      change('vgcfgbackup VG', 'Back up LVM metadata only. File contents need separate backups (lvm2).'),
      risk('lvextend -L +SIZE /dev/VG/LV', 'Allocate additional space, e.g. SIZE = 2G. Verify backups and free extents. Filesystem growth is separate (lvm2).')
    ],
    'SAN storage and multipath': [
      admin('multipath -ll', 'Check WWIDs, path groups and failed paths (device-mapper-multipath).'),
      admin(legacy ? 'multipathd -k"show paths"' : 'multipathd show paths', 'Review path status from the running multipath daemon.'),
      admin(legacy ? 'multipathd -k"show maps"' : 'multipathd show maps', 'Map device aliases to multipath IDs (device-mapper-multipath).'),
      admin('dmsetup ls --tree', 'Inspect dependencies before any storage work (device-mapper).'),
      read('cat /sys/class/fc_host/hostN/port_state', 'Verify Fibre Channel link state. Replace N with the adapter number.'),
      read('cat /sys/class/fc_host/hostN/port_name', 'Match the adapter WWPN to switch zoning. Requires FC hardware.'),
      admin('iscsiadm -m session', 'Check active iSCSI sessions (iscsi-initiator-utils).')
    ],
    'SCSI device discovery': [
      read('ls /sys/class/scsi_host', 'Identify host adapters before a targeted scan.'),
      read('lsscsi -g', 'Match host, channel, target and LUN to device nodes (lsscsi).'),
      read('cat /sys/block/DEVICE/device/state', 'Read a SCSI path state. Use a block name without /dev/.'),
      admin('sg_inq /dev/DEVICE', 'Query device identity (sg3_utils). Confirm the intended path.'),
      risk('echo "CHANNEL TARGET LUN" > /sys/class/scsi_host/hostN/scan', 'Root shell only. Discover one approved LUN after checking zoning and multipath. Scans can disrupt I/O.')
    ],
    'Networking and routing': [
      read('ip addr show', 'Interface addresses and prefixes (iproute).'),
      read('ip -s link show IFACE', 'Inspect link state, drops and packet errors.'),
      read('ip route show', 'Main IPv4 routing table.'),
      read('ip route get DESTINATION_IP', 'Resolve the route and source address without sending a packet.'),
      read('ip rule show', 'Check policy routing priority and table selection.'),
      read('ip neigh show', 'Review neighbor reachability.'),
      admin('ss -lntup', 'Map listening ports to processes (iproute).'),
      admin('ethtool IFACE', 'Check negotiated speed, duplex and carrier (ethtool).'),
      ...(legacy ? [
        read('ls /etc/sysconfig/network-scripts/ifcfg-*', 'Legacy ifcfg profiles used by network scripts or NetworkManager.'),
        read('nmcli con list', 'List saved connections with the older NetworkManager CLI, if installed.')
      ] : [
        read('nmcli device status', 'NetworkManager device state and active profile.'),
        read('nmcli connection show', version === 7 ? 'NetworkManager profiles. Legacy network scripts may also manage ifcfg files.' : version === 8 ? 'NetworkManager profiles. Legacy network-scripts are optional and deprecated.' : 'NetworkManager defaults to keyfiles for new profiles. Existing ifcfg profiles may still load.'),
        read('nmcli connection show --active', 'Match active profiles to devices (NetworkManager).'),
        ...(version === 8 ? [read('rpm -q network-scripts', 'Check whether the optional legacy scripts are installed before investigating ifup behavior.')] : []),
        ...(version === 9 ? [read('nmcli -f TYPE,FILENAME,NAME connection', 'Locate NetworkManager keyfiles and identify profiles still using ifcfg storage.')] : [])
      ])
    ],
    'DNS troubleshooting': [
      read('cat /etc/resolv.conf', 'Inspect current resolvers and search suffixes. The file may be generated.'),
      read('grep "^hosts:" /etc/nsswitch.conf', 'Check lookup order for local files and DNS.'),
      read('getent hosts HOSTNAME', 'Test name resolution through the system resolver.'),
      read('dig HOSTNAME A', 'Inspect IPv4 answers, TTL and response status (bind-utils).'),
      read('dig @DNS_SERVER HOSTNAME AAAA', 'Query one resolver for IPv6 records (bind-utils).'),
      read('dig -x ADDRESS', 'Check reverse DNS (bind-utils).')
    ],
    'Network bonding': [
      read('ls /proc/net/bonding', 'List active bonds when the bonding driver exposes them.'),
      read('cat /proc/net/bonding/BOND', 'Check mode, active member, MII state and failure counts.'),
      read('cat /sys/class/net/BOND/bonding/slaves', 'List attached interfaces.'),
      read('cat /sys/class/net/BOND/bonding/miimon', 'Link monitoring interval in milliseconds.'),
      read(legacy ? 'grep BONDING_OPTS /etc/sysconfig/network-scripts/ifcfg-BOND' : 'nmcli connection show PROFILE', legacy ? 'Compare saved network script options to active settings.' : 'Review the saved NetworkManager bond profile before failover testing.')
    ],
    'Service management': legacy ? [
      admin(service, 'Check a SysV init script on this Upstart-based release.'),
      read('initctl list', 'Inspect native Upstart jobs.'),
      admin('chkconfig --list SERVICE', 'Check SysV startup by runlevel.'),
      change('chkconfig SERVICE on', 'Enable SysV startup at configured runlevels. Does not start now.'),
      risk('service SERVICE restart', 'Restart a SysV service. Check active sessions and dependencies.')
    ] : [
      read(service, 'Inspect systemd unit state. Full logs may need journal access.'),
      read('systemctl is-enabled SERVICE.service', 'Check persistent startup configuration.'),
      read('systemctl --failed', 'Inspect failed units, including mounts.'),
      read('systemctl list-units --type=service', 'List loaded active services. SysV compatibility varies by package.'),
      change('systemctl enable SERVICE.service', 'Enable startup without starting the unit now.'),
      change('systemctl daemon-reload', 'Reload systemd unit definitions after editing.'),
      risk('systemctl restart SERVICE.service', 'Interrupts the service. Verify dependencies and recovery access.')
    ],
    'Boot and GRUB troubleshooting': [
      read('cat /proc/cmdline', 'Current boot arguments. Redact sensitive values before sharing.'),
      read('rpm -q kernel', 'Compare installed kernel builds to the running version.'),
      ...(legacy ? [
        read('runlevel', 'Previous and current runlevels.'),
        admin('cat /boot/grub/grub.conf', 'GRUB Legacy on BIOS hosts. Protect password hashes. EFI paths differ.'),
        admin('tail -n 80 /var/log/boot.log', 'Check boot messages when boot logging is enabled.')
      ] : [
        read('systemctl get-default', 'Default systemd boot target.'),
        admin('cat /etc/default/grub', 'GRUB2 generation defaults. Active entries can differ.'),
        admin('grubby --info=ALL', modern ? 'Review kernel entries managed through boot loader specifications (grubby).' : 'Review GRUB2 kernel entries and arguments (grubby).'),
        admin('journalctl -b -1 -p err', 'Previous boot errors if retained by journald.')
      ]),
      risk(legacy ? 'shutdown -r now' : 'systemctl reboot', 'Immediate outage. Drain traffic, confirm console access and schedule downtime first.')
    ],
    'Package management': [
      read('rpm -q PACKAGE', 'Installed RPM version and architecture.'),
      read('rpm -qf /absolute/path/to/FILE', 'Identify the package owning a file.'),
      read('rpm -ql PACKAGE', 'List installed package paths.'),
      read(pkg + ' info PACKAGE', modern ? 'DNF package details. The yum compatibility command uses DNF technology.' : 'Inspect package metadata through YUM.'),
      read(pkg + ' check-update', 'Look for available updates. Exit 100 means updates exist. Metadata may refresh.'),
      read(pkg + ' history list', 'Review recorded package transactions.'),
      ...(modern ? [
        read('yum list installed', 'YUM-compatible interface to DNF. Some older plugins and flags differ.'),
        read('dnf module list', 'Inspect streams available in enabled modular repositories.')
      ] : []),
      change(pkg + ' install PACKAGE', 'Review repository, dependencies and transaction before approving.')
    ],
    'Repository configuration': [
      read(pkg + ' repolist all', 'Check enabled and disabled repository IDs.'),
      read('ls /etc/yum.repos.d/', 'Locate repository definitions. Do not manually edit generated redhat.repo.'),
      read(pkg + ' provides "*/BINARY"', 'Find a package supplying a missing executable.'),
      change(modern ? 'dnf config-manager --set-enabled REPO_ID' : 'yum-config-manager --enable REPO_ID',
        'Enable a trusted, locally managed repository (' + (modern ? 'dnf-plugins-core' : 'yum-utils') + '). Use RHSM for managed content.')
    ],
    'Subscription management': [
      admin('subscription-manager identity', 'Verify registration (subscription-manager). Redact system identifiers.'),
      admin('subscription-manager status', 'Inspect status. With Simple Content Access, use identity to confirm registration.'),
      admin('subscription-manager repos --list-enabled', 'Inspect enabled Red Hat content on registered hosts (RHSM).'),
      admin('subscription-manager release --show', 'Check for a pinned minor release on supported RHSM clients.'),
      change('subscription-manager repos --enable=REPO_ID', 'Enable entitled content. Confirm release and architecture first.')
    ],
    'SELinux': [
      read('getenforce', 'Current enforcement mode (libselinux-utils).'),
      read('sestatus', 'Loaded policy and configured mode (policycoreutils).'),
      read('ls -Zd DIRECTORY', 'Inspect a directory security context.'),
      read('getsebool -a', 'Inspect current SELinux booleans (libselinux-utils).'),
      admin('semanage fcontext -l', 'Review persistent label rules (' + (modern ? 'policycoreutils-python-utils' : 'policycoreutils-python') + ').'),
      admin('restorecon -nv FILE', 'Preview a label correction without applying it (policycoreutils).'),
      change('restorecon -v FILE', 'Restore the policy label. Verify the preview and application access first.')
    ],
    'Firewall': [
      ...(legacy ? [
        admin('service iptables status', 'Inspect the SysV IPv4 firewall service. IPv6 rules are separate.'),
        admin('ip6tables -L -n -v', 'Review IPv6 chains and counters (iptables).'),
        admin('iptables-save', 'Print IPv4 rules to stdout without changing them.'),
        risk('service iptables restart', 'Replaces active rules with saved policy. Verify SSH access from a console first.')
      ] : [
        admin('firewall-cmd --state', 'Check firewalld. Avoid running competing firewall managers.'),
        admin('firewall-cmd --get-active-zones', 'Map interfaces and sources to active zones (firewalld).'),
        admin('firewall-cmd --zone=ZONE --list-all', 'Inspect effective runtime permissions (firewalld).'),
        admin('firewall-cmd --permanent --zone=ZONE --list-all', 'Compare saved policy before a reload (firewalld).'),
        risk('firewall-cmd --reload', 'Drops runtime-only changes. Verify permanent management access and console fallback.')
      ]),
      ...(modern ? [admin('nft list ruleset', 'Inspect nftables rules, including the default firewalld backend (nftables).')] : []),
      admin('iptables -L -n -v', legacy ? 'List IPv4 filter rules and counters.' : modern ? 'Compatibility view via iptables-nft' + (version === 9 ? ' (deprecated).' : '.') + ' Native nftables rules may be missed.' : 'Inspect IPv4 rules. The iptables-services package is an alternative to firewalld.')
    ],
    'SSH': [
      admin('sshd -t', 'Validate server configuration and host keys before reload (openssh-server).'),
      admin('sshd -T', 'Inspect effective defaults. Match blocks depend on connection details.'),
      read('ssh-keygen -lf HOST_KEY.pub', 'Compare a public host key fingerprint with a trusted record (openssh-clients).'),
      read('ssh -V', 'Identify the OpenSSH client build (openssh-clients).'),
      risk(legacy ? 'service sshd reload' : 'systemctl reload sshd', 'Apply SSH changes after validation. Keep an existing session and test a second login.')
    ],
    'Logging and auditing': [
      admin('tail -n 100 /var/log/messages', legacy ? 'Review recent rsyslog system messages.' : 'Traditional log if rsyslog is installed and configured alongside journald.'),
      admin('tail -n 100 /var/log/secure', 'Inspect authentication events with standard rsyslog rules. Protect account details.'),
      ...(legacy ? [admin('service rsyslog status', 'Check the rsyslog daemon.')] : [
        admin('journalctl -b -p warning', 'Warnings and more severe events from this boot.'),
        admin('journalctl -u SERVICE.service --since "1 hour ago"', 'Scope the systemd journal to a unit and time window.'),
        admin('journalctl --disk-usage', 'Space used by active and archived journal files.')
      ]),
      admin('auditctl -s', 'Inspect audit status, backlog and lost records (audit).'),
      admin('auditctl -l', 'List active audit rules (audit).'),
      admin('ausearch -m AVC -ts today', 'Find SELinux denials recorded today (audit).')
    ],
    'Kernel parameters and modules': [
      read('sysctl vm.swappiness', 'Review swap preference (procps).'),
      read('sysctl net.ipv4.ip_forward', 'Check IPv4 packet forwarding.'),
      read('lsmod', 'List loaded modules and reference counts.'),
      read('modinfo MODULE', 'Review module path, version and parameters.'),
      admin('modprobe -n -v MODULE', 'Preview dependency loading without inserting the module.'),
      change('sysctl -w KEY=VALUE', 'Temporary kernel tuning. Record the old value and validate range and impact first.')
    ],
    'Cron and scheduling': [
      read('crontab -l', 'List your jobs (cronie). Schedules can contain sensitive arguments.'),
      read('cat /etc/crontab', 'Inspect system schedules and their execution users.'),
      read('ls -l /etc/cron.d/', 'Locate package and administrator job definitions.'),
      read('atq', 'Pending one-time jobs for this user (at).'),
      ...(!legacy ? [read('systemctl list-timers --all', 'Compare next and previous systemd timer runs.')] : []),
      change('crontab -e', 'Edit your own schedule (cronie). Verify time zone and overlapping runs.', false)
    ],
    'NTP and Chrony': [
      read('date "+%F %T %Z %z"', 'Local clock, zone and UTC offset.'),
      ...(version <= 7 ? [
        read('ntpq -pn', legacy ? 'Inspect numeric NTP peers and the selected source (ntp).' : 'Alternative for hosts using ntpd (ntp). Do not run two clock daemons.'),
        admin(legacy ? 'service ntpd status' : 'systemctl status ntpd', 'Check ntpd when installed (ntp).')
      ] : []),
      ...(!legacy ? [
        read('timedatectl status', 'Check configured time zone and synchronization status.'),
        read('chronyc tracking', modern ? 'Check reference, offset and drift. Chrony is the standard NTP implementation (chrony).' : 'Check clock discipline on chronyd hosts (chrony).'),
        read('chronyc sources -v', 'Review source reachability and the selected peer (chrony).'),
        read('chronyc sourcestats -v', 'Compare source jitter and estimated drift (chrony).')
      ] : [])
    ],
    'Hardware diagnostics': [
      admin('dmidecode -t system', 'Inspect firmware-reported model and serial number (dmidecode). Redact identifiers.'),
      read('lspci -nn', 'Map PCI devices to vendor and device IDs (pciutils).'),
      read('lsusb', 'Inventory USB devices (usbutils).'),
      admin('smartctl -a /dev/DEVICE', 'Inspect SMART data on supported devices (smartmontools). May wake a disk.'),
      admin('ipmitool sensor list', 'Read local management controller sensors (ipmitool and IPMI drivers).'),
      read('numactl --hardware', 'Check NUMA nodes, memory and distances (numactl).')
    ],
    'Production troubleshooting': [
      read('w', 'Check active sessions and load before maintenance. Protect user details.'),
      read('last -x | head', 'Correlate recent logins, reboots and shutdown records.'),
      read('cat /proc/loadavg', 'Compare queue pressure against CPU count. Blocked tasks also contribute.'),
      read('cat /proc/sys/fs/file-nr', 'System file handle allocation and ceiling.'),
      read('ss -s', 'Summarize socket states before investigating individual connections.'),
      admin('dmesg | tail -n 80', 'Look for kernel errors, OOM kills and device resets.'),
      admin('lsof -nP -iTCP:PORT', 'Identify processes using a TCP port without DNS delays (lsof).'),
      read('sar -n DEV 1 5', 'Compare traffic rates by interface during an incident (sysstat).'),
      read('iostat -dx 2 5', 'Correlate device queues with latency (sysstat). Ignore the first cumulative report.')
    ]
  };
}
