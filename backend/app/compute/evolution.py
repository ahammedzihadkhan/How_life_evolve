import math
from typing import Any

import numpy as np


def _kimura_fixation_prob(ne: int, p0: float, s: float, h: float) -> float:
    """Kimura (1962) diffusion approximation for arbitrary dominance h."""
    if p0 <= 0.0:
        return 0.0
    if p0 >= 1.0:
        return 1.0
    if abs(s) < 1e-8 or abs(ne * s) < 1e-8:
        return float(p0)

    def _integral(upper: float, steps: int = 200) -> float:
        xs = np.linspace(0.0, upper, steps + 1)
        # -2 * integral M(x)/V(x) dx = -4 * Ne * s * (h*x + (1 - 2*h)*x^2 / 2)
        exps = np.clip(-4.0 * ne * s * (h * xs + 0.5 * (1.0 - 2.0 * h) * (xs**2)), -60.0, 60.0)
        return float(np.trapezoid(np.exp(exps), xs))

    denom = _integral(1.0)
    if denom == 0.0 or not math.isfinite(denom):
        return float(p0)
    val = _integral(p0) / denom
    return float(max(0.0, min(1.0, val)))


def run_wright_fisher(
    *,
    ne: int = 100,
    p0: float = 0.5,
    s: float = 0.0,
    h: float = 0.5,
    mu: float = 0.0,
    migration: float = 0.0,
    migrant_p: float = 0.5,
    generations: int = 100,
    replicates: int = 12,
    seed: int | None = None,
) -> dict[str, Any]:
    rng = np.random.default_rng(seed)
    n_chrom = 2 * ne
    freqs = np.full(replicates, float(p0), dtype=np.float64)

    trajectories: list[list[float]] = [[round(float(freqs[r]), 5)] for r in range(replicates)]
    mean_traj = [round(float(np.mean(freqs)), 5)]
    het_traj = [round(float(np.mean(2.0 * freqs * (1.0 - freqs))), 5)]

    w_aa = 1.0 + s
    w_aa_het = 1.0 + h * s
    w_ref = 1.0

    def _step_metrics(p_val: float) -> tuple[float, float, float]:
        w_bar = (p_val**2) * w_aa + 2.0 * p_val * (1.0 - p_val) * w_aa_het + ((1.0 - p_val) ** 2) * w_ref
        p_sel = ((p_val**2) * w_aa + p_val * (1.0 - p_val) * w_aa_het) / w_bar if w_bar > 0 else p_val
        delta_sel = p_sel - p_val
        sd = math.sqrt(max(0.0, p_val * (1.0 - p_val) / n_chrom))
        return round(float(delta_sel), 6), round(float(sd), 6), round(float(w_bar), 6)

    d0, sd0, w0 = _step_metrics(float(freqs[0]))
    gen_inspect: list[dict[str, Any]] = [
        {
            "gen": 0,
            "p": round(float(freqs[0]), 5),
            "deltaSelection": d0,
            "samplingSd": sd0,
            "meanFitness": w0,
        }
    ]

    for gen in range(1, generations + 1):
        w_bar = (
            (freqs**2) * w_aa
            + 2.0 * freqs * (1.0 - freqs) * w_aa_het
            + ((1.0 - freqs) ** 2) * w_ref
        )
        p_sel = np.where(
            w_bar > 0,
            ((freqs**2) * w_aa + freqs * (1.0 - freqs) * w_aa_het) / w_bar,
            freqs,
        )
        p_mut = p_sel * (1.0 - mu) + (1.0 - p_sel) * mu if mu > 0 else p_sel
        p_mig = (1.0 - migration) * p_mut + migration * migrant_p if migration > 0 else p_mut
        p_clipped = np.clip(p_mig, 0.0, 1.0)

        counts = rng.binomial(n_chrom, p_clipped)
        freqs = counts / float(n_chrom)

        for r in range(replicates):
            trajectories[r].append(round(float(freqs[r]), 5))
        mean_traj.append(round(float(np.mean(freqs)), 5))
        het_traj.append(round(float(np.mean(2.0 * freqs * (1.0 - freqs))), 5))

        delta_sel, sd, mean_fit = _step_metrics(float(freqs[0]))
        gen_inspect.append(
            {
                "gen": gen,
                "p": round(float(freqs[0]), 5),
                "deltaSelection": delta_sel,
                "samplingSd": sd,
                "meanFitness": mean_fit,
            }
        )

    fixation_count = int(np.sum(freqs >= 1.0 - 1e-9))
    loss_count = int(np.sum(freqs <= 1e-9))
    polymorphic_count = replicates - fixation_count - loss_count

    return {
        "ne": ne,
        "p0": p0,
        "s": s,
        "h": h,
        "generations": generations,
        "replicates": replicates,
        "trajectories": trajectories,
        "meanTrajectory": mean_traj,
        "heterozygosity": het_traj,
        "fixationCount": fixation_count,
        "lossCount": loss_count,
        "polymorphicCount": polymorphic_count,
        "empiricalFixationProb": round(fixation_count / replicates, 4),
        "kimuraFixationProb": round(_kimura_fixation_prob(ne, p0, s, h), 4),
        "generationInspect": gen_inspect,
    }


def run_coalescent(
    *,
    sample_size: int = 10,
    ne: int = 1000,
    theta: float = 4.0,
    seed: int | None = None,
) -> dict[str, Any]:
    rng = np.random.default_rng(seed)

    nodes: list[dict[str, Any]] = [
        {
            "id": i,
            "time": 0.0,
            "children": [],
            "parent": None,
            "branchLength": 0.0,
            "mutations": 0,
            "leaves": [i],
            "expectedWait": 0.0,
        }
        for i in range(sample_size)
    ]
    active = list(range(sample_size))
    current_time = 0.0
    next_id = sample_size

    while len(active) > 1:
        k = len(active)
        rate = k * (k - 1) / 2.0
        wait = float(rng.exponential(1.0 / rate))
        current_time += wait

        picked_idx = rng.choice(k, size=2, replace=False)
        left_id = active[int(picked_idx[0])]
        right_id = active[int(picked_idx[1])]

        for child_id in (left_id, right_id):
            blen = current_time - nodes[child_id]["time"]
            muts = int(rng.poisson((theta / 2.0) * blen)) if blen > 0 else 0
            nodes[child_id]["parent"] = next_id
            nodes[child_id]["branchLength"] = round(blen, 5)
            nodes[child_id]["mutations"] = muts

        merged_leaves = sorted(nodes[left_id]["leaves"] + nodes[right_id]["leaves"])
        nodes.append(
            {
                "id": next_id,
                "time": round(current_time, 5),
                "children": [left_id, right_id],
                "parent": None,
                "branchLength": 0.0,
                "mutations": 0,
                "leaves": merged_leaves,
                "expectedWait": round(2.0 / (k * (k - 1)), 5),
                "expectedWaitGens": round((4.0 * ne) / (k * (k - 1)), 2),
            }
        )
        active = [aid for aid in active if aid not in (left_id, right_id)] + [next_id]
        next_id += 1

    total_branch_length = sum(float(n["branchLength"]) for n in nodes)
    segregating_sites = sum(int(n["mutations"]) for n in nodes)

    # Compute exact pairwise nucleotide differences pi from infinite-sites mutations on branches
    pair_diff_sum = 0
    for n in nodes:
        muts = int(n["mutations"])
        if muts == 0:
            continue
        k_sub = len(n["leaves"])
        pair_diff_sum += muts * k_sub * (sample_size - k_sub)

    n_pairs = sample_size * (sample_size - 1) / 2.0
    pi = pair_diff_sum / n_pairs if n_pairs > 0 else 0.0

    a1 = sum(1.0 / i for i in range(1, sample_size))
    a2 = sum(1.0 / (i * i) for i in range(1, sample_size))
    b1 = (sample_size + 1) / (3.0 * (sample_size - 1))
    b2 = (2.0 * (sample_size**2 + sample_size + 3)) / (9.0 * sample_size * (sample_size - 1))
    c1 = b1 - 1.0 / a1
    c2 = b2 - (sample_size + 2) / (a1 * sample_size) + a2 / (a1**2)
    e1 = c1 / a1
    e2 = c2 / (a1**2 + a2)

    theta_w = segregating_sites / a1 if a1 > 0 else 0.0
    variance = e1 * segregating_sites + e2 * segregating_sites * (segregating_sites - 1)
    if segregating_sites == 0 or variance <= 1e-12:
        tajima_d = 0.0
    else:
        tajima_d = (pi - theta_w) / math.sqrt(variance)

    return {
        "sampleSize": sample_size,
        "ne": ne,
        "theta": theta,
        "nodes": nodes,
        "mrcaTime": round(current_time, 5),
        "mrcaGenerations": round(current_time * 2.0 * ne, 1),
        "totalBranchLength": round(total_branch_length, 5),
        "segregatingSites": segregating_sites,
        "pi": round(pi, 4),
        "wattersonTheta": round(theta_w, 4),
        "tajimaD": round(tajima_d, 4),
        "tajimaTerms": {
            "a1": round(a1, 4),
            "a2": round(a2, 4),
            "e1": round(e1, 5),
            "e2": round(e2, 5),
            "variance": round(variance, 5),
        },
    }


def run_ltee(
    *,
    generations: int = 75000,
    step: int = 1500,
    mutation_rate: float = 1.0,
    enable_citrate_event: bool = True,
    seed: int | None = None,
) -> dict[str, Any]:
    rng = np.random.default_rng(seed)
    points: list[dict[str, Any]] = []
    events: list[dict[str, Any]] = []

    a_param = 0.005 * max(0.2, mutation_rate)
    b_param = 0.00018

    cit_potentiated = False
    cit_actualized = False
    cit_bonus = 0.0
    cumulative_sweeps = 0

    for gen in range(0, generations + 1, step):
        # Wiser diminishing-returns power law baseline w(t) = (1 + a*t)^0.25-like form
        w_base = (1.0 + b_param * gen) ** 0.145 * (1.0 + min(0.18, a_param * 2.5))
        if gen == 0:
            w_base = 1.0

        noise = float(rng.normal(0.0, 0.004)) if gen > 0 else 0.0
        sweep_this_step = 0
        if gen > 0 and rng.random() < min(0.45, 0.12 * mutation_rate):
            sweep_this_step = 1
            cumulative_sweeps += 1

        if enable_citrate_event and not cit_potentiated and gen >= 20000:
            cit_potentiated = True
            events.append(
                {
                    "gen": gen,
                    "type": "potentiation",
                    "label": "Potentiating mutations (citT background)",
                }
            )
        if enable_citrate_event and cit_potentiated and not cit_actualized and gen >= 31500:
            cit_actualized = True
            cit_bonus = 0.19
            events.append(
                {
                    "gen": gen,
                    "type": "cit_plus",
                    "label": "Ara-3 tandem duplication rnk-citT (Cit+ unlocked)",
                }
            )

        fitness = max(1.0, w_base + cit_bonus + noise) if gen > 0 else 1.0
        points.append(
            {
                "gen": gen,
                "relativeFitness": round(fitness, 4),
                "cumulativeSweeps": cumulative_sweeps,
                "citPlusActive": cit_actualized,
            }
        )

    return {
        "generations": generations,
        "points": points,
        "events": events,
        "finalFitness": points[-1]["relativeFitness"] if points else 1.0,
    }


def run_phylo_clock(
    *,
    sequences: list[dict[str, str]],
    mutation_rate_per_myr: float = 0.002,
) -> dict[str, Any]:
    names = [s["name"].strip() for s in sequences]
    seqs = [s["seq"].strip().upper() for s in sequences]
    lengths = {len(seq) for seq in seqs}
    if len(lengths) != 1 or 0 in lengths:
        raise ValueError("All aligned sequences must have identical non-zero length.")

    n = len(seqs)
    seq_len = len(seqs[0])
    purines = {"A", "G"}
    pyrimidines = {"C", "T", "U"}

    pairwise: list[dict[str, Any]] = []
    matrix = [[0.0 for _ in range(n)] for _ in range(n)]

    for i in range(n):
        for j in range(i + 1, n):
            s1, s2 = seqs[i], seqs[j]
            valid = 0
            diffs = 0
            ts = 0
            tv = 0
            for a, b in zip(s1, s2):
                if a in ("-", "N", "?") or b in ("-", "N", "?"):
                    continue
                valid += 1
                if a != b:
                    diffs += 1
                    if (a in purines and b in purines) or (a in pyrimidines and b in pyrimidines):
                        ts += 1
                    else:
                        tv += 1

            p_dist = diffs / valid if valid > 0 else 0.0
            p_prop = ts / valid if valid > 0 else 0.0
            q_prop = tv / valid if valid > 0 else 0.0

            jc_saturated = p_dist >= 0.75
            jc_dist = (
                None
                if jc_saturated
                else round(-0.75 * math.log(1.0 - (4.0 / 3.0) * p_dist), 5)
            )

            k2p_term1 = 1.0 - 2.0 * p_prop - q_prop
            k2p_term2 = 1.0 - 2.0 * q_prop
            if k2p_term1 <= 0.0 or k2p_term2 <= 0.0:
                k2p_dist = None
            else:
                k2p_dist = round(-0.5 * math.log(k2p_term1) - 0.25 * math.log(k2p_term2), 5)

            eff_dist = jc_dist if jc_dist is not None else p_dist
            div_ma = round(eff_dist / (2.0 * mutation_rate_per_myr), 3) if mutation_rate_per_myr > 0 else None

            matrix[i][j] = round(eff_dist, 5)
            matrix[j][i] = round(eff_dist, 5)

            pairwise.append(
                {
                    "a": names[i],
                    "b": names[j],
                    "comparedSites": valid,
                    "differences": diffs,
                    "transitions": ts,
                    "transversions": tv,
                    "pDistance": round(p_dist, 5),
                    "jcDistance": jc_dist,
                    "k2pDistance": k2p_dist,
                    "jcSaturated": jc_saturated,
                    "divergenceMa": div_ma,
                }
            )

    return {
        "labels": names,
        "sequenceLength": seq_len,
        "mutationRatePerMyr": mutation_rate_per_myr,
        "distanceMatrix": matrix,
        "pairwise": pairwise,
    }
