from __future__ import annotations
import random
from typing import Literal, Dict

AttackType = Literal["normal", "dos", "probe", "r2l", "u2r"]

# Minimal raw NSL-KDD features the pipeline expects: all numeric + 3 categoricals
# We'll provide plausible defaults and tweak a few fields per attack type.
BASE_FEATURES = {
    'duration': 0,
    'protocol_type': 'tcp',
    'service': 'http',
    'flag': 'SF',
    'src_bytes': 100,
    'dst_bytes': 300,
    'land': 0,
    'wrong_fragment': 0,
    'urgent': 0,
    'hot': 0,
    'num_failed_logins': 0,
    'logged_in': 1,
    'num_compromised': 0,
    'root_shell': 0,
    'su_attempted': 0,
    'num_root': 0,
    'num_file_creations': 0,
    'num_shells': 0,
    'num_access_files': 0,
    'num_outbound_cmds': 0,
    'is_host_login': 0,
    'is_guest_login': 0,
    'count': 5,
    'srv_count': 5,
    'serror_rate': 0.0,
    'srv_serror_rate': 0.0,
    'rerror_rate': 0.0,
    'srv_rerror_rate': 0.0,
    'same_srv_rate': 0.85,
    'diff_srv_rate': 0.05,
    'srv_diff_host_rate': 0.05,
    'dst_host_count': 50,
    'dst_host_srv_count': 30,
    'dst_host_same_srv_rate': 0.8,
    'dst_host_diff_srv_rate': 0.1,
    'dst_host_same_src_port_rate': 0.5,
    'dst_host_srv_diff_host_rate': 0.1,
    'dst_host_serror_rate': 0.0,
    'dst_host_srv_serror_rate': 0.0,
    'dst_host_rerror_rate': 0.0,
    'dst_host_srv_rerror_rate': 0.0,
}


def jitter(val: float, scale: float = 0.1, min_val: float | None = None, max_val: float | None = None) -> float:
    out = val * (1.0 + random.uniform(-scale, scale))
    if min_val is not None:
        out = max(min_val, out)
    if max_val is not None:
        out = min(max_val, out)
    return out


def simulate_features(kind: AttackType, intensity: float = 1.0) -> Dict:
    f = dict(BASE_FEATURES)
    # Clamp intensity between 1x and 3x
    intensity = max(1.0, min(3.0, float(intensity)))

    if kind == "normal":
        f.update({
            'protocol_type': 'tcp', 'service': 'http', 'flag': 'SF',
            'src_bytes': int(jitter(1200, 0.2, 100)),
            'dst_bytes': int(jitter(2400, 0.2, 200)),
            'same_srv_rate': jitter(0.95, 0.02, 0.85, 1.0),
            'serror_rate': jitter(0.0, 0.01, 0.0, 0.05),
            'srv_serror_rate': jitter(0.0, 0.01, 0.0, 0.05),
            'rerror_rate': jitter(0.0, 0.01, 0.0, 0.05),
            'srv_rerror_rate': jitter(0.0, 0.01, 0.0, 0.05),
            'count': int(jitter(5, 0.2, 1)),
            'srv_count': int(jitter(5, 0.2, 1)),
        })

    elif kind == "dos":
        # Aggressive DoS: packets flood with high same service rate, near-1 error rates, maxed host counts
        f.update({
            'protocol_type': random.choice(['icmp', 'tcp']),
            'service': random.choice(['ecr_i', 'http', 'smtp']),
            'flag': 'SF',
            'src_bytes': int(jitter(5 / intensity, 0.5, 0)),
            'dst_bytes': int(jitter(5 / intensity, 0.5, 0)),
            'count': int(jitter(500 * intensity, 0.1, 200)),
            'srv_count': int(jitter(500 * intensity, 0.1, 200)),
            'serror_rate': min(1.0, jitter(0.98 + 0.005 * (intensity - 1), 0.01, 0.9, 1.0)),
            'srv_serror_rate': min(1.0, jitter(0.98 + 0.005 * (intensity - 1), 0.01, 0.9, 1.0)),
            'same_srv_rate': min(1.0, jitter(0.99, 0.003, 0.95, 1.0)),
            'dst_host_count': int(jitter(255, 0.0, 255)),
            'dst_host_srv_count': int(jitter(255, 0.0, 255)),
            'dst_host_serror_rate': min(1.0, jitter(0.98 + 0.005 * (intensity - 1), 0.01, 0.9, 1.0)),
            'dst_host_srv_serror_rate': min(1.0, jitter(0.98 + 0.005 * (intensity - 1), 0.01, 0.9, 1.0)),
            'dst_host_same_src_port_rate': min(1.0, jitter(0.98, 0.01, 0.9, 1.0)),
        })

    elif kind == "probe":
        # Aggressive probe: high diversity of services/hosts, moderate bytes
        f.update({
            # Use only NSL-KDD known services; 'domain_u' (not 'domain') is the valid token
            'protocol_type': 'tcp', 'service': random.choice(['ftp', 'telnet', 'http', 'smtp', 'domain_u']), 'flag': 'SF',
            'src_bytes': int(jitter(50, 0.5, 0)),
            'dst_bytes': int(jitter(50, 0.5, 0)),
            'diff_srv_rate': min(1.0, jitter(0.95 + 0.01 * (intensity - 1), 0.02, 0.85, 1.0)),
            'srv_diff_host_rate': min(1.0, jitter(0.95 + 0.01 * (intensity - 1), 0.02, 0.85, 1.0)),
            'dst_host_diff_srv_rate': min(1.0, jitter(0.95 + 0.01 * (intensity - 1), 0.02, 0.85, 1.0)),
            'dst_host_srv_diff_host_rate': min(1.0, jitter(0.95 + 0.01 * (intensity - 1), 0.02, 0.85, 1.0)),
            'count': int(jitter(100 * intensity, 0.15, 50)),
            'srv_count': int(jitter(100 * intensity, 0.15, 50)),
        })

    elif kind == "r2l":
        # Aggressive remote-to-local: many failed logins, not logged in, access anomalies
        f.update({
            # Prefer services that exist in NSL-KDD for R2L
            'protocol_type': 'tcp', 'service': random.choice(['ftp', 'imap4', 'pop_3', 'smtp', 'ftp_data']), 'flag': 'SF',
            'logged_in': 0,
            'num_failed_logins': int(jitter(15 * intensity, 0.15, 6)),
            'hot': int(jitter(10 * intensity, 0.2, 3)),
            'num_access_files': int(jitter(8 * intensity, 0.2, 3)),
            'count': int(jitter(60 * intensity, 0.15, 20)),
        })

    elif kind == "u2r":
        # Aggressive user-to-root: root privileges escalated, compromised hosts
        f.update({
            # Use services common in U2R patterns and present in NSL-KDD
            'protocol_type': 'tcp', 'service': random.choice(['telnet', 'ftp', 'http']), 'flag': 'SF',
            'num_compromised': int(jitter(40 * intensity, 0.2, 15)),
            'root_shell': 1,
            'num_root': int(jitter(20 * intensity, 0.2, 8)),
            'su_attempted': 1,
            'src_bytes': int(jitter(30 / intensity, 0.3, 1)),
            'dst_bytes': int(jitter(30 / intensity, 0.3, 1)),
        })

    # keep values in bounds
    f['serror_rate'] = max(0.0, min(1.0, f['serror_rate']))
    f['srv_serror_rate'] = max(0.0, min(1.0, f['srv_serror_rate']))
    f['rerror_rate'] = max(0.0, min(1.0, f['rerror_rate']))
    f['srv_rerror_rate'] = max(0.0, min(1.0, f['srv_rerror_rate']))
    f['same_srv_rate'] = max(0.0, min(1.0, f['same_srv_rate']))
    f['diff_srv_rate'] = max(0.0, min(1.0, f['diff_srv_rate']))
    f['srv_diff_host_rate'] = max(0.0, min(1.0, f['srv_diff_host_rate']))
    f['dst_host_same_srv_rate'] = max(0.0, min(1.0, f['dst_host_same_srv_rate']))
    f['dst_host_diff_srv_rate'] = max(0.0, min(1.0, f['dst_host_diff_srv_rate']))
    f['dst_host_same_src_port_rate'] = max(0.0, min(1.0, f['dst_host_same_src_port_rate']))
    f['dst_host_srv_diff_host_rate'] = max(0.0, min(1.0, f['dst_host_srv_diff_host_rate']))
    f['dst_host_serror_rate'] = max(0.0, min(1.0, f['dst_host_serror_rate']))
    f['dst_host_srv_serror_rate'] = max(0.0, min(1.0, f['dst_host_srv_serror_rate']))
    f['dst_host_rerror_rate'] = max(0.0, min(1.0, f['dst_host_rerror_rate']))
    f['dst_host_srv_rerror_rate'] = max(0.0, min(1.0, f['dst_host_srv_rerror_rate']))

    # Ensure integers are ints
    for key in [
        'duration','src_bytes','dst_bytes','land','wrong_fragment','urgent','hot','num_failed_logins','logged_in',
        'num_compromised','root_shell','su_attempted','num_root','num_file_creations','num_shells','num_access_files',
        'num_outbound_cmds','is_host_login','is_guest_login','count','srv_count','dst_host_count','dst_host_srv_count'
    ]:
        f[key] = int(f.get(key, 0))

    return f
