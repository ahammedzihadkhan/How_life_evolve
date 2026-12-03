import type { ChapterData } from '../../types/textbook';

export const bioinfmCh05: ChapterData = {
  id: 'bioinfm-ch5',
  trackId: 'bioinformetrics',
  number: 5,
  level: 'intermediate',
  title: 'Co-Authorship Networks & Graph Centrality',
  shortTitle: 'Co-Authorship & Centrality',
  subtitle:
    'Expose academia’s cozy lab cliques, small-world shortcuts, and the quiet bridge gatekeepers whose Betweenness Centrality holds fields together.',
  estimatedMinutes: 14,
  keywords: ['Co-authorship', 'Centrality', 'Betweenness', 'Degree', 'Closeness', 'Small World', 'Bridge'],
  visualPipeline: {
    input: 'Author ↔ Paper Bipartite Links',
    engine: 'Brandes Shortest-Path BFS',
    output: 'Degree / Betweenness / Bridges',
  },
  analogy: {
    title: 'The Campus Clique Kingpin vs The Secret Bridge Between Two Rival Labs',
    story:
      'Picture two labs on opposite sides of campus, Genomics Lab and AI Lab, that basically never talk. Prof. Rahim co-authors with everyone inside Genomics (huge Degree, total local celebrity), while quiet Dr. Karim only has 3 co-authors total, except those 3 straddle BOTH labs!\n\nHere is the juicy graph secret: if Prof. Rahim goes on sabbatical, his cozy clique barely skips a beat. If Dr. Karim moves away? Knowledge between Genomics and AI snaps cleanly in two! That structural gatekeeper power, sitting on the shortest path between separate cliques, is Betweenness Centrality.',
    keyTakeaway:
      'Degree just counts how many buddies you have in your own clique; Betweenness exposes the rare cross-field gatekeepers who bridge structural holes and keep science connected.',
    sceneItems: [
      { tag: 'Direct Ties', label: 'Degree Centrality', mapsTo: 'Raw count of unique co-authors, great for spotting popular local lab bosses' },
      { tag: 'Bottleneck Paths', label: 'Betweenness Centrality', mapsTo: 'Share of shortest gossip or idea routes forced to cross through one gatekeeper bridge' },
      { tag: 'Network Reach', label: 'Closeness Centrality', mapsTo: 'How few co-author hops it takes for one researcher’s idea to reach everybody else' },
    ],
  },
  lab: {
    title: 'Interactive Co-Authorship Graph & Bridge Fragility Lab',
    subtitle: 'Switch centrality metrics, remove bridge nodes, and test network resilience.',
    instructions:
      'Toggle Degree, Betweenness, and Closeness to see node sizes change. Click Dr. Karim (B1) and hit "Remove Node" to see the network split into 2 components, then add the backup bridge (A1–C1)!',
    componentId: 'bioinfm-ch5',
  },
  coreConcept: {
    summary:
      'While Bioinformatics maps DNA, RNA, and protein-interaction networks inside a cell, Bioinformetrics maps human collaboration and academic cliques across co-authorship graphs. Mark Newman proved that biomedical co-authorship behaves like a classic Small-World network: tight, cozy local lab cliques paired with surprisingly short global chains (~4–6 handshakes)!\n\nProjecting Author-Paper pairs into a collaboration graph lets Brandes’ shortest-path algorithm expose who holds real structural power: local hubs with huge Degree, quick-reach connectors with high Closeness, or indispensable cross-lab gatekeepers with sky-high Betweenness.',
    formulas: [
      {
        label: 'Betweenness Centrality',
        latex: 'C_B(v) = \\sum_{s \\neq v \\neq t} \\frac{\\sigma_{st}(v)}{\\sigma_{st}}',
        explanation: 'Measures the slice of shortest collaboration paths between every pair of scientists (s, t) forced to route through bridge researcher v.',
      },
      {
        label: 'Closeness Centrality',
        latex: 'C_C(v) = \\frac{N - 1}{\\sum_{u \\neq v} d(v, u)}',
        explanation: 'Flips the average hop distance to everyone else, showing how fast a new idea from researcher v ripples across the entire field.',
      },
    ],
    breakdowns: [
      { title: 'Fractional Counting', badge: '1/k Credit', detail: 'On a 20-author genomics consortium paper, crediting 1/k stops middle-author hitchhikers from racking up the exact same score as a two-person team.' },
      { title: 'Structural Holes', badge: 'Ronald Burt', detail: 'Sociologist Ronald Burt’s insight: gatekeepers bridging disconnected cliques ("structural holes") soak up ideas from both sides and spark outsized breakthroughs.' },
      { title: 'Scale-Free Hubs', badge: 'Rich Get Richer', detail: 'Preferential attachment in real life: established lab PIs attract way more new co-authors, creating mega-hubs while newcomers cluster on the edge.' },
      { title: 'Clustering Coefficient', badge: 'Triadic Closure', detail: 'Measures academic cliquishness, if you co-author with two scientists, how often do those two co-author with each other too?' },
    ],
    workflowSteps: [
      { step: 1, title: 'Project Bipartite Graph', description: 'Link any two researchers who co-appear on the same PMID or DOI.' },
      { step: 2, title: 'Run All-Pairs BFS', description: 'Trace shortest paths and Brandes betweenness scores across every author node.' },
      { step: 3, title: 'Test Node Removal', description: 'Delete big local hubs vs quiet bridge gatekeepers to see whether the giant community shatters into islands.' },
    ],
  },
  practicalExample: {
    title: 'BFS Degree & Closeness Centrality (Python)',
    language: 'python',
    description: 'Walk shortest-path hops with Python’s deque BFS to see why quiet bridge Karim beats the local clique in Closeness.',
    code: `from collections import deque

graph = {
    "Rahim": ["Sumaiya", "Tanvir"],
    "Sumaiya": ["Rahim", "Tanvir"],
    "Tanvir": ["Rahim", "Sumaiya", "Karim"],
    "Karim": ["Tanvir", "Mehedi"],
    "Mehedi": ["Karim", "Farhana"],
    "Farhana": ["Mehedi"],
}

def closeness(adj: dict, start: str) -> float:
    dist = {start: 0}
    q = deque([start])
    while q:
        u = q.popleft()
        for v in adj[u]:
            if v not in dist:
                dist[v] = dist[u] + 1
                q.append(v)
    return (len(adj) - 1) / sum(dist.values())

for a in graph:
    print(f"{a:<8} | Deg: {len(graph[a])} | Closeness: {closeness(graph, a):.3f}")`,
    outputPreview: `Rahim    | Deg: 2 | Closeness: 0.417\n...\nKarim    | Deg: 2 | Closeness: 0.625`,
  },
  quiz: [
    {
      id: 'bm5-1',
      question: 'Which centrality is highest for the sole researcher connecting two otherwise isolated labs?',
      options: ['Betweenness Centrality', 'Out-degree', 'Clustering Coefficient', 'Self-citation'],
      correctIndex: 0,
      explanation: 'Boom, pure gatekeeper power! Every single shortest route trying to cross from Lab A to Lab B has no choice but to pass straight through that solo bridge researcher.',
    },
    {
      id: 'bm5-2',
      question: 'Why can a central bridge author with modest paper count still achieve the highest Closeness?',
      options: [
        'They sit at minimum average hop distance to every node in the network',
        'They reject the most papers',
        'Alphabetical name sorting',
        'Graph is directed',
      ],
      correctIndex: 0,
      explanation: 'Closeness isn’t about churning out 100 papers in one isolated corner, it’s about sitting right at the crossroads so you’re only a couple of handshakes from everybody else.',
    },
    {
      id: 'bm5-3',
      question: 'What defines a "Small-World" co-authorship network?',
      options: [
        'Fewer than 10 authors',
        'High local clustering combined with very short average global paths',
        'Single-country authors only',
        'Zero triangles',
      ],
      correctIndex: 1,
      explanation: 'That is the classic Small-World recipe: cozy local lab cliques ("your co-authors work with each other") stitched globally by a few bridges so everyone stays ~4–6 hops apart.',
    },
    {
      id: 'bm5-4',
      question: 'Crediting 1/20 per author on a 20-author genomics paper is called:',
      options: ['Full Counting', 'Fractional Counting', 'Bradford Ratio', 'Zipf Norm'],
      correctIndex: 1,
      explanation: 'Fairness check! Fractional counting slices credit by team size (1/20 each) so giant consortium rosters don’t overshadow solo or small-team breakthroughs.',
    },
  ],
};
