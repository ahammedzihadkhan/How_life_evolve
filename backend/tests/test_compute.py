def test_wright_fisher_deterministic_and_bounds(client):
    res = client.post(
        "/api/compute/evolution/wright-fisher",
        json={"ne": 50, "p0": 0.5, "s": 0.1, "h": 0.5, "generations": 40, "replicates": 8, "seed": 42},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["ok"] is True
    assert len(body["trajectories"]) == 8
    assert len(body["trajectories"][0]) == 41
    assert len(body["generationInspect"]) == 41
    assert 0.0 <= body["kimuraFixationProb"] <= 1.0
    assert body["kimuraFixationProb"] > 0.5
    assert body["fixationCount"] + body["lossCount"] + body["polymorphicCount"] == 8

    # Deterministic under same seed
    res2 = client.post(
        "/api/compute/evolution/wright-fisher",
        json={"ne": 50, "p0": 0.5, "s": 0.1, "h": 0.5, "generations": 40, "replicates": 8, "seed": 42},
    )
    assert res2.json()["meanTrajectory"] == body["meanTrajectory"]

    # Reject excessive replicates (> 100)
    bad = client.post("/api/compute/evolution/wright-fisher", json={"replicates": 500})
    assert bad.status_code == 422


def test_coalescent_and_tajima_d(client):
    res = client.post(
        "/api/compute/evolution/coalescent",
        json={"sample_size": 12, "ne": 1000, "theta": 5.0, "seed": 7},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["sampleSize"] == 12
    # Binary coalescent tree has 2*n - 1 nodes
    assert len(body["nodes"]) == 23
    assert body["mrcaTime"] > 0
    assert body["tajimaTerms"]["a1"] > 0
    assert isinstance(body["tajimaD"], float)


def test_ltee_and_phylo_clock(client):
    ltee = client.post(
        "/api/compute/evolution/ltee",
        json={"generations": 45000, "step": 1500, "mutation_rate": 1.0, "enable_citrate_event": True, "seed": 11},
    )
    assert ltee.status_code == 200
    lb = ltee.json()
    assert lb["points"][0]["relativeFitness"] == 1.0
    assert lb["finalFitness"] > 1.15
    assert any(e["type"] == "cit_plus" for e in lb["events"])

    clock = client.post(
        "/api/compute/evolution/phylo-clock",
        json={
            "sequences": [
                {"name": "Human", "seq": "ATGCGTACGTAC"},
                {"name": "Chimp", "seq": "ATGCGTACGTAT"},
                {"name": "Macaque", "seq": "ATGAGTGCATAT"},
            ],
            "mutation_rate_per_myr": 0.002,
        },
    )
    assert clock.status_code == 200
    cb = clock.json()
    assert len(cb["pairwise"]) == 3
    hc = cb["pairwise"][0]
    assert hc["differences"] == 1
    assert hc["jcSaturated"] is False
    assert hc["divergenceMa"] > 0


def test_alignment_global_local_and_blosum62(client):
    glob = client.post(
        "/api/compute/bioinfo/align",
        json={"seq1": "GATTACA", "seq2": "GCATGCU", "mode": "global", "scoring": "dna", "match": 1, "mismatch": -1, "gap": -1},
    )
    assert glob.status_code == 200
    gb = glob.json()
    assert len(gb["alignedSeq1"]) == len(gb["alignedSeq2"])
    assert gb["matrix"] is not None
    assert gb["provenance"][1][1]["chosen"] in ("diag", "up", "left")
    assert gb["traceback"][0] == [0, 0]

    # Protein local alignment with BLOSUM62
    prot = client.post(
        "/api/compute/bioinfo/align",
        json={"seq1": "MVLSPADKTNVKAAWGKV", "seq2": "SPADKTNV", "mode": "local", "scoring": "blosum62", "gap": -4},
    )
    assert prot.status_code == 200
    pb = prot.json()
    assert pb["alignedSeq1"] == "SPADKTNV"
    assert pb["identityPct"] == 100.0


def test_blast_hmm_debruijn_bwt_and_tree(client):
    blast = client.post(
        "/api/compute/bioinfo/blast-seed",
        json={"query": "ATGCGATGCA", "database": "TTTTATGCGATGCACCCC", "k": 4},
    )
    assert blast.status_code == 200
    assert blast.json()["bestHsp"]["identityPct"] == 100.0

    hmm = client.post(
        "/api/compute/bioinfo/hmm-viterbi",
        json={
            "sequence": "GCGCAT",
            "states": ["CpG", "Bg"],
            "start_probs": {"CpG": 0.5, "Bg": 0.5},
            "transitions": {"CpG": {"CpG": 0.8, "Bg": 0.2}, "Bg": {"CpG": 0.2, "Bg": 0.8}},
            "emissions": {
                "CpG": {"A": 0.1, "C": 0.4, "G": 0.4, "T": 0.1},
                "Bg": {"A": 0.3, "C": 0.2, "G": 0.2, "T": 0.3},
            },
        },
    )
    assert hmm.status_code == 200
    hb = hmm.json()
    assert len(hb["viterbiPath"]) == 6
    for p in hb["posteriors"]:
        assert abs(sum(p.values()) - 1.0) < 1e-4

    dbg = client.post(
        "/api/compute/bioinfo/debruijn",
        json={"reads": ["ATGGC", "TGGCG", "GGCGT"], "k": 3},
    )
    assert dbg.status_code == 200
    assert dbg.json()["contig"] == "ATGGCGT"

    bwt = client.post(
        "/api/compute/bioinfo/bwt",
        json={"text": "GATATATGCATATACTT", "pattern": "ATAT"},
    )
    assert bwt.status_code == 200
    assert bwt.json()["matchPositions"] == [1, 3, 9]

    tree = client.post(
        "/api/compute/bioinfo/tree",
        json={
            "method": "nj",
            "labels": ["A", "B", "C", "D"],
            "distance_matrix": [
                [0.0, 5.0, 9.0, 9.0],
                [5.0, 0.0, 10.0, 10.0],
                [9.0, 10.0, 0.0, 8.0],
                [9.0, 10.0, 8.0, 0.0],
            ],
        },
    )
    assert tree.status_code == 200
    tb = tree.json()
    assert tb["newick"].endswith(";")
    assert len(tb["mergeSteps"]) == 3
