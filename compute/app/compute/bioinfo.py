import math
from collections import defaultdict
from typing import Any

from Bio.Align import substitution_matrices

_BLOSUM62 = substitution_matrices.load("BLOSUM62")


def _sub_score(a: str, b: str, scoring: str, match: float, mismatch: float) -> float:
    if scoring == "blosum62":
        aa = a.upper()
        bb = b.upper()
        if (aa, bb) in _BLOSUM62:
            return float(_BLOSUM62[(aa, bb)])
        if (bb, aa) in _BLOSUM62:
            return float(_BLOSUM62[(bb, aa)])
        return -4.0 if aa != bb else 4.0
    return float(match) if a.upper() == b.upper() else float(mismatch)


def run_alignment(
    *,
    seq1: str,
    seq2: str,
    mode: str = "global",
    scoring: str = "dna",
    match: float = 2.0,
    mismatch: float = -1.0,
    gap: float = -2.0,
) -> dict[str, Any]:
    s1 = seq1.strip().upper()
    s2 = seq2.strip().upper()
    n, m = len(s1), len(s2)
    is_local = mode == "local"

    dp = [[0.0] * (m + 1) for _ in range(n + 1)]
    ptr = [["stop"] * (m + 1) for _ in range(n + 1)]
    provenance: list[list[dict[str, Any] | None]] | None = (
        [[None] * (m + 1) for _ in range(n + 1)] if (n <= 40 and m <= 40) else None
    )

    if not is_local:
        for i in range(1, n + 1):
            dp[i][0] = round(i * gap, 4)
            ptr[i][0] = "up"
        for j in range(1, m + 1):
            dp[0][j] = round(j * gap, 4)
            ptr[0][j] = "left"

    best_score = 0.0 if is_local else -math.inf
    best_pos = (0, 0) if is_local else (n, m)

    for i in range(1, n + 1):
        for j in range(1, m + 1):
            sub = _sub_score(s1[i - 1], s2[j - 1], scoring, match, mismatch)
            diag_val = round(dp[i - 1][j - 1] + sub, 4)
            up_val = round(dp[i - 1][j] + gap, 4)
            left_val = round(dp[i][j - 1] + gap, 4)

            if is_local:
                cand = max(0.0, diag_val, up_val, left_val)
                dp[i][j] = cand
                if cand == 0.0:
                    chosen = "stop"
                elif cand == diag_val:
                    chosen = "diag"
                elif cand == up_val:
                    chosen = "up"
                else:
                    chosen = "left"
                if cand > best_score:
                    best_score = cand
                    best_pos = (i, j)
            else:
                cand = max(diag_val, up_val, left_val)
                dp[i][j] = cand
                if cand == diag_val:
                    chosen = "diag"
                elif cand == up_val:
                    chosen = "up"
                else:
                    chosen = "left"

            ptr[i][j] = chosen
            if provenance is not None:
                provenance[i][j] = {
                    "diag": diag_val,
                    "up": up_val,
                    "left": left_val,
                    "subScore": round(sub, 4),
                    "chosen": chosen,
                }

    if not is_local:
        best_score = dp[n][m]
        best_pos = (n, m)

    a1: list[str] = []
    a2: list[str] = []
    traceback: list[list[int]] = []
    ci, cj = best_pos

    while True:
        traceback.append([ci, cj])
        if is_local:
            if dp[ci][cj] <= 0.0 or ptr[ci][cj] == "stop" or (ci == 0 and cj == 0):
                break
        else:
            if ci == 0 and cj == 0:
                break

        direction = ptr[ci][cj]
        if direction == "diag" and ci > 0 and cj > 0:
            a1.append(s1[ci - 1])
            a2.append(s2[cj - 1])
            ci -= 1
            cj -= 1
        elif direction == "up" and ci > 0:
            a1.append(s1[ci - 1])
            a2.append("-")
            ci -= 1
        elif direction == "left" and cj > 0:
            a1.append("-")
            a2.append(s2[cj - 1])
            cj -= 1
        else:
            break

    aligned1 = "".join(reversed(a1))
    aligned2 = "".join(reversed(a2))
    traceback.reverse()

    midline_chars: list[str] = []
    matches = 0
    for c1, c2 in zip(aligned1, aligned2):
        if c1 == c2 and c1 != "-":
            midline_chars.append("|")
            matches += 1
        elif c1 != "-" and c2 != "-" and _sub_score(c1, c2, scoring, match, mismatch) > 0:
            midline_chars.append(":")
        else:
            midline_chars.append(" ")

    aln_len = len(aligned1)
    identity_pct = round((matches / aln_len) * 100.0, 2) if aln_len > 0 else 0.0

    return {
        "mode": mode,
        "scoring": scoring,
        "seq1": s1,
        "seq2": s2,
        "alignedSeq1": aligned1,
        "alignedSeq2": aligned2,
        "midline": "".join(midline_chars),
        "score": round(float(best_score), 4),
        "matches": matches,
        "alignmentLength": aln_len,
        "identityPct": identity_pct,
        "traceback": traceback,
        "matrix": dp if provenance is not None else None,
        "provenance": provenance,
    }


def run_blast_seed(
    *,
    query: str,
    database: str,
    k: int = 3,
    match: float = 2.0,
    mismatch: float = -3.0,
    drop_threshold: float = 4.0,
) -> dict[str, Any]:
    q = query.strip().upper()
    db = database.strip().upper()

    db_index: dict[str, list[int]] = defaultdict(list)
    for j in range(0, max(0, len(db) - k + 1)):
        db_index[db[j : j + k]].append(j)

    seeds: list[dict[str, Any]] = []
    for i in range(0, max(0, len(q) - k + 1)):
        kmer = q[i : i + k]
        for j in db_index.get(kmer, []):
            seeds.append({"kmer": kmer, "queryPos": i, "dbPos": j})

    lam = 0.623
    k_stat = 0.41
    seen_spans: set[tuple[int, int, int, int]] = set()
    hsps: list[dict[str, Any]] = []

    for seed in seeds:
        qi = seed["queryPos"]
        dj = seed["dbPos"]
        # Seed initial score
        seed_score = sum(match if q[qi + o] == db[dj + o] else mismatch for o in range(k))

        # Extend left with X-drop
        l_q, l_d = qi, dj
        best_l_q, best_l_d = qi, dj
        cur_score = seed_score
        best_score = seed_score
        while l_q > 0 and l_d > 0:
            l_q -= 1
            l_d -= 1
            cur_score += match if q[l_q] == db[l_d] else mismatch
            if cur_score >= best_score:
                best_score = cur_score
                best_l_q, best_l_d = l_q, l_d
            if best_score - cur_score > drop_threshold:
                break

        # Extend right from (qi + k - 1, dj + k - 1) starting from best left extension score
        r_q, r_d = qi + k - 1, dj + k - 1
        best_r_q, best_r_d = r_q, r_d
        cur_score = best_score
        while r_q + 1 < len(q) and r_d + 1 < len(db):
            r_q += 1
            r_d += 1
            cur_score += match if q[r_q] == db[r_d] else mismatch
            if cur_score >= best_score:
                best_score = cur_score
                best_r_q, best_r_d = r_q, r_d
            if best_score - cur_score > drop_threshold:
                break

        span = (best_l_q, best_r_q, best_l_d, best_r_d)
        if span in seen_spans:
            continue
        seen_spans.add(span)

        bit_score = (lam * best_score - math.log(k_stat)) / math.log(2.0)
        e_value = k_stat * max(1, len(q)) * max(1, len(db)) * math.exp(-lam * best_score)
        q_sub = q[best_l_q : best_r_q + 1]
        d_sub = db[best_l_d : best_r_d + 1]
        matches = sum(1 for a, b in zip(q_sub, d_sub) if a == b)

        hsps.append(
            {
                "queryStart": best_l_q,
                "queryEnd": best_r_q,
                "dbStart": best_l_d,
                "dbEnd": best_r_d,
                "querySub": q_sub,
                "dbSub": d_sub,
                "rawScore": round(best_score, 3),
                "bitScore": round(bit_score, 3),
                "eValue": float(f"{e_value:.4e}"),
                "identityPct": round((matches / max(1, len(q_sub))) * 100.0, 2),
                "seed": seed,
            }
        )

    hsps.sort(key=lambda h: (-h["rawScore"], h["eValue"]))
    return {
        "k": k,
        "queryLength": len(q),
        "dbLength": len(db),
        "seedCount": len(seeds),
        "seeds": seeds[:100],
        "hsps": hsps[:25],
        "bestHsp": hsps[0] if hsps else None,
    }


def run_hmm_viterbi(
    *,
    sequence: str,
    states: list[str],
    start_probs: dict[str, float],
    transitions: dict[str, dict[str, float]],
    emissions: dict[str, dict[str, float]],
) -> dict[str, Any]:
    seq = sequence.strip().upper()
    if not seq or not states:
        raise ValueError("Sequence and states must be non-empty.")

    n_pos = len(seq)
    n_states = len(states)
    eps = 1e-12

    def _log(p: float) -> float:
        return math.log(max(eps, float(p)))

    # 1. Log-space Viterbi
    v_dp = [[0.0] * n_states for _ in range(n_pos)]
    back = [[0] * n_states for _ in range(n_pos)]

    for si, st in enumerate(states):
        em_p = emissions.get(st, {}).get(seq[0], eps)
        st_p = start_probs.get(st, eps)
        v_dp[0][si] = _log(st_p) + _log(em_p)

    for t in range(1, n_pos):
        sym = seq[t]
        for si, st in enumerate(states):
            em_log = _log(emissions.get(st, {}).get(sym, eps))
            best_val = -math.inf
            best_prev = 0
            for pi, prev_st in enumerate(states):
                tr_log = _log(transitions.get(prev_st, {}).get(st, eps))
                score = v_dp[t - 1][pi] + tr_log + em_log
                if score > best_val:
                    best_val = score
                    best_prev = pi
            v_dp[t][si] = best_val
            back[t][si] = best_prev

    last_best_idx = max(range(n_states), key=lambda i: v_dp[n_pos - 1][i])
    best_log_prob = v_dp[n_pos - 1][last_best_idx]

    path_idx = [0] * n_pos
    path_idx[n_pos - 1] = last_best_idx
    for t in range(n_pos - 1, 0, -1):
        path_idx[t - 1] = back[t][path_idx[t]]
    viterbi_path = [states[i] for i in path_idx]

    # 2. Scaled Forward-Backward for exact posterior state probabilities
    alpha = [[0.0] * n_states for _ in range(n_pos)]
    scales = [1.0] * n_pos

    for si, st in enumerate(states):
        alpha[0][si] = max(eps, start_probs.get(st, eps)) * max(eps, emissions.get(st, {}).get(seq[0], eps))
    s0 = sum(alpha[0]) or 1.0
    scales[0] = 1.0 / s0
    alpha[0] = [a * scales[0] for a in alpha[0]]

    for t in range(1, n_pos):
        sym = seq[t]
        for si, st in enumerate(states):
            em = max(eps, emissions.get(st, {}).get(sym, eps))
            alpha[t][si] = em * sum(
                alpha[t - 1][pi] * max(eps, transitions.get(prev_st, {}).get(st, eps))
                for pi, prev_st in enumerate(states)
            )
        st_sum = sum(alpha[t]) or 1.0
        scales[t] = 1.0 / st_sum
        alpha[t] = [a * scales[t] for a in alpha[t]]

    beta = [[0.0] * n_states for _ in range(n_pos)]
    beta[n_pos - 1] = [scales[n_pos - 1] for _ in range(n_states)]
    for t in range(n_pos - 2, -1, -1):
        next_sym = seq[t + 1]
        for si, st in enumerate(states):
            beta[t][si] = sum(
                max(eps, transitions.get(st, {}).get(nxt_st, eps))
                * max(eps, emissions.get(nxt_st, {}).get(next_sym, eps))
                * beta[t + 1][ni]
                for ni, nxt_st in enumerate(states)
            ) * scales[t]

    posteriors: list[dict[str, float]] = []
    for t in range(n_pos):
        raw = [alpha[t][i] * beta[t][i] for i in range(n_states)]
        denom = sum(raw) or 1.0
        posteriors.append(
            {states[i]: round(raw[i] / denom, 6) for i in range(n_states)}
        )

    trace = [
        {
            "pos": t,
            "base": seq[t],
            "viterbiState": viterbi_path[t],
            "posteriors": posteriors[t],
            "viterbiLogScores": {states[i]: round(v_dp[t][i], 4) for i in range(n_states)},
        }
        for t in range(n_pos)
    ]

    return {
        "sequence": seq,
        "states": states,
        "viterbiPath": viterbi_path,
        "viterbiPathString": "".join(s[0] for s in viterbi_path),
        "bestLogProb": round(best_log_prob, 5),
        "posteriors": posteriors,
        "trace": trace,
    }


def run_debruijn(*, reads: list[str], k: int = 3) -> dict[str, Any]:
    cleaned = [r.strip().upper() for r in reads if len(r.strip()) >= k]
    if not cleaned:
        raise ValueError(f"At least one read of length >= {k} is required.")

    adj: dict[str, list[str]] = defaultdict(list)
    in_deg: dict[str, int] = defaultdict(int)
    out_deg: dict[str, int] = defaultdict(int)
    nodes_set: set[str] = set()
    edge_counts: dict[tuple[str, str, str], int] = defaultdict(int)

    for read in cleaned:
        for i in range(0, len(read) - k + 1):
            kmer = read[i : i + k]
            u = kmer[:-1]
            v = kmer[1:]
            key = (u, v, kmer)
            if key not in edge_counts:
                adj[u].append(v)
                out_deg[u] += 1
                in_deg[v] += 1
            nodes_set.add(u)
            nodes_set.add(v)
            edge_counts[key] += 1

    for u in adj:
        adj[u].sort()

    # Hierholzer trail reconstruction starting from semi-Eulerian start vertex
    local_adj = {u: list(vs) for u, vs in adj.items()}
    start_node = next(
        (u for u in sorted(nodes_set) if out_deg[u] - in_deg[u] == 1),
        next((u for u in sorted(nodes_set) if out_deg[u] > 0), ""),
    )

    eulerian_path: list[str] = []
    if start_node:
        stack = [start_node]
        circuit: list[str] = []
        while stack:
            curr = stack[-1]
            if local_adj.get(curr):
                nxt = local_adj[curr].pop(0)
                stack.append(nxt)
            else:
                circuit.append(stack.pop())
        eulerian_path = list(reversed(circuit))

    contig = ""
    if eulerian_path:
        contig = eulerian_path[0] + "".join(node[-1] for node in eulerian_path[1:])

    nodes = [
        {
            "id": u,
            "inDegree": in_deg[u],
            "outDegree": out_deg[u],
        }
        for u in sorted(nodes_set)
    ]
    edges = [
        {"source": u, "target": v, "kmer": kmer, "weight": cnt}
        for (u, v, kmer), cnt in sorted(edge_counts.items())
    ]

    return {
        "k": k,
        "readCount": len(cleaned),
        "nodes": nodes,
        "edges": edges,
        "eulerianPath": eulerian_path,
        "contig": contig,
    }


def run_bwt(*, text: str, pattern: str = "") -> dict[str, Any]:
    raw = text.strip().upper()
    if not raw:
        raise ValueError("Reference text cannot be empty.")
    t_str = raw if raw.endswith("$") else f"{raw}$"
    n = len(t_str)

    sa = sorted(range(n), key=lambda idx: t_str[idx:] + t_str[:idx])
    bwt = "".join(t_str[(idx - 1) % n] for idx in sa)

    chars = sorted(set(bwt))
    sorted_first = sorted(bwt)
    c_table: dict[str, int] = {}
    for ch in chars:
        c_table[ch] = sorted_first.index(ch)

    # Full Occ table: occ[i][ch] = count of ch in bwt[:i]
    occ: dict[str, list[int]] = {ch: [0] * (n + 1) for ch in chars}
    for i, ch in enumerate(bwt):
        for sym in chars:
            occ[sym][i + 1] = occ[sym][i] + (1 if ch == sym else 0)

    pat = pattern.strip().upper()
    search_steps: list[dict[str, Any]] = []
    match_positions: list[int] = []

    if pat:
        top = 0
        bottom = n - 1
        valid = True
        for step_idx, ch in enumerate(reversed(pat), start=1):
            t_before, b_before = top, bottom
            if ch not in c_table:
                search_steps.append(
                    {
                        "step": step_idx,
                        "char": ch,
                        "topBefore": t_before,
                        "bottomBefore": b_before,
                        "topAfter": 1,
                        "bottomAfter": 0,
                        "count": 0,
                    }
                )
                valid = False
                top, bottom = 1, 0
                break
            top = c_table[ch] + occ[ch][top]
            bottom = c_table[ch] + occ[ch][bottom + 1] - 1
            count = max(0, bottom - top + 1)
            search_steps.append(
                {
                    "step": step_idx,
                    "char": ch,
                    "topBefore": t_before,
                    "bottomBefore": b_before,
                    "topAfter": top,
                    "bottomAfter": bottom,
                    "count": count,
                }
            )
            if top > bottom:
                valid = False
                break

        if valid and top <= bottom:
            match_positions = sorted(sa[idx] for idx in range(top, bottom + 1))

    return {
        "text": t_str,
        "bwt": bwt,
        "suffixArray": sa,
        "cTable": c_table,
        "occTable": occ,
        "pattern": pat,
        "matchPositions": match_positions,
        "searchSteps": search_steps,
    }


def _pairwise_distances_from_sequences(sequences: list[dict[str, str]]) -> tuple[list[str], list[list[float]]]:
    labels = [s["name"].strip() for s in sequences]
    seqs = [s["seq"].strip().upper() for s in sequences]
    lengths = {len(s) for s in seqs}
    if len(lengths) != 1 or 0 in lengths:
        raise ValueError("All aligned sequences must share a non-zero equal length.")
    n = len(seqs)
    mat = [[0.0] * n for _ in range(n)]
    for i in range(n):
        for j in range(i + 1, n):
            valid = 0
            diffs = 0
            for a, b in zip(seqs[i], seqs[j]):
                if a in ("-", "N", "?") or b in ("-", "N", "?"):
                    continue
                valid += 1
                if a != b:
                    diffs += 1
            d = diffs / valid if valid > 0 else 0.0
            mat[i][j] = round(d, 5)
            mat[j][i] = round(d, 5)
    return labels, mat


def run_phylo_tree(
    *,
    method: str = "nj",
    labels: list[str] | None = None,
    distance_matrix: list[list[float]] | None = None,
    sequences: list[dict[str, str]] | None = None,
) -> dict[str, Any]:
    if distance_matrix is not None:
        n = len(distance_matrix)
        if n < 2 or any(len(row) != n for row in distance_matrix):
            raise ValueError("Distance matrix must be a square NxN matrix with N >= 2.")
        resolved_labels = labels if labels and len(labels) == n else [f"Taxon_{i + 1}" for i in range(n)]
        mat = [[float(distance_matrix[i][j]) for j in range(n)] for i in range(n)]
    elif sequences is not None and len(sequences) >= 2:
        resolved_labels, mat = _pairwise_distances_from_sequences(sequences)
        n = len(resolved_labels)
    else:
        raise ValueError("Provide either distance_matrix or >= 2 aligned sequences.")

    original_matrix = [[round(v, 5) for v in row] for row in mat]
    active: list[dict[str, Any]] = [
        {"id": i, "label": resolved_labels[i], "newick": resolved_labels[i], "size": 1, "height": 0.0}
        for i in range(n)
    ]
    d: dict[tuple[int, int], float] = {}
    for i in range(n):
        for j in range(n):
            d[(i, j)] = mat[i][j]

    merge_steps: list[dict[str, Any]] = []
    next_id = n

    while len(active) > 1:
        r = len(active)
        if method == "nj" and r > 2:
            row_sums = {
                a["id"]: sum(d[(a["id"], b["id"])] for b in active if b["id"] != a["id"])
                for a in active
            }
            best_q = math.inf
            best_pair = (0, 1)
            for ia in range(r):
                for ib in range(ia + 1, r):
                    aid = active[ia]["id"]
                    bid = active[ib]["id"]
                    q_val = (r - 2) * d[(aid, bid)] - row_sums[aid] - row_sums[bid]
                    if q_val < best_q:
                        best_q = q_val
                        best_pair = (ia, ib)

            ia, ib = best_pair
            na, nb = active[ia], active[ib]
            aid, bid = na["id"], nb["id"]
            dist_ab = d[(aid, bid)]
            limb_a = 0.5 * dist_ab + (row_sums[aid] - row_sums[bid]) / (2.0 * (r - 2))
            limb_b = dist_ab - limb_a

            new_id = next_id
            next_id += 1
            for node in active:
                cid = node["id"]
                if cid in (aid, bid):
                    continue
                nd = 0.5 * (d[(aid, cid)] + d[(bid, cid)] - dist_ab)
                d[(new_id, cid)] = nd
                d[(cid, new_id)] = nd
            d[(new_id, new_id)] = 0.0

            new_newick = f"({na['newick']}:{limb_a:.4f},{nb['newick']}:{limb_b:.4f})"
            merge_steps.append(
                {
                    "step": len(merge_steps) + 1,
                    "left": na["label"],
                    "right": nb["label"],
                    "joined": f"({na['label']}+{nb['label']})",
                    "distance": round(dist_ab, 5),
                    "qMin": round(best_q, 5),
                    "limbA": round(limb_a, 5),
                    "limbB": round(limb_b, 5),
                }
            )
            active = [x for idx, x in enumerate(active) if idx not in (ia, ib)] + [
                {"id": new_id, "label": f"({na['label']}+{nb['label']})", "newick": new_newick, "size": na["size"] + nb["size"], "height": 0.0}
            ]
        else:
            # UPGMA (or final NJ 2-node join)
            best_d = math.inf
            best_pair = (0, 1)
            for ia in range(r):
                for ib in range(ia + 1, r):
                    val = d[(active[ia]["id"], active[ib]["id"])]
                    if val < best_d:
                        best_d = val
                        best_pair = (ia, ib)
            ia, ib = best_pair
            na, nb = active[ia], active[ib]
            aid, bid = na["id"], nb["id"]

            if method == "nj":
                limb_a = 0.5 * best_d
                limb_b = 0.5 * best_d
                height = 0.0
            else:
                height = 0.5 * best_d
                limb_a = max(0.0, height - na["height"])
                limb_b = max(0.0, height - nb["height"])

            new_id = next_id
            next_id += 1
            for node in active:
                cid = node["id"]
                if cid in (aid, bid):
                    continue
                nd = (na["size"] * d[(aid, cid)] + nb["size"] * d[(bid, cid)]) / float(
                    na["size"] + nb["size"]
                )
                d[(new_id, cid)] = nd
                d[(cid, new_id)] = nd
            d[(new_id, new_id)] = 0.0

            new_newick = f"({na['newick']}:{limb_a:.4f},{nb['newick']}:{limb_b:.4f})"
            merge_steps.append(
                {
                    "step": len(merge_steps) + 1,
                    "left": na["label"],
                    "right": nb["label"],
                    "joined": f"({na['label']}+{nb['label']})",
                    "distance": round(best_d, 5),
                    "qMin": None,
                    "limbA": round(limb_a, 5),
                    "limbB": round(limb_b, 5),
                }
            )
            active = [x for idx, x in enumerate(active) if idx not in (ia, ib)] + [
                {"id": new_id, "label": f"({na['label']}+{nb['label']})", "newick": new_newick, "size": na["size"] + nb["size"], "height": height}
            ]

    return {
        "method": method,
        "labels": resolved_labels,
        "distanceMatrix": original_matrix,
        "mergeSteps": merge_steps,
        "newick": f"{active[0]['newick']};",
    }
