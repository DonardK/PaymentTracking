# Graph Report - PaymentTracking  (2026-06-10)

## Corpus Check
- 53 files · ~26,159 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 230 nodes · 384 edges · 23 communities (18 shown, 5 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 9 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3a23ca17`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]

## God Nodes (most connected - your core abstractions)
1. `a` - 18 edges
2. `cn()` - 15 edges
3. `v` - 15 edges
4. `z()` - 14 edges
5. `main()` - 14 edges
6. `parseMoney()` - 11 edges
7. `formatEur()` - 9 edges
8. `createClient()` - 9 edges
9. `f()` - 8 edges
10. `T()` - 8 edges

## Surprising Connections (you probably didn't know these)
- `onSubmit()` --calls--> `createInstallmentAction()`  [INFERRED]
  components/add-record-forms.tsx → app/actions/records.ts
- `onSubmit()` --calls--> `createProjectAction()`  [INFERRED]
  components/add-record-forms.tsx → app/actions/records.ts
- `onSubmit()` --calls--> `createProjectAction()`  [INFERRED]
  components/projektet-client.tsx → app/actions/records.ts
- `onSubmit()` --calls--> `updateProjectAction()`  [INFERRED]
  components/projektet-client.tsx → app/actions/records.ts
- `onSubmit()` --calls--> `createContractAction()`  [INFERRED]
  components/add-record-forms.tsx → app/actions/records.ts

## Communities (23 total, 5 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.09
Nodes (6): a, c(), h(), j(), q(), r

### Community 1 - "Community 1"
Cohesion: 0.1
Nodes (7): markInstallmentPaidAction(), InstallmentRowActions(), LogoutButton(), PieChart(), formatEur(), parseMoney(), createClient()

### Community 2 - "Community 2"
Cohesion: 0.11
Nodes (16): createContractAction(), createInstallmentAction(), createPaymentAction(), createProjectAction(), deleteContractAction(), deleteProjectAction(), updateContractAction(), updateProjectAction() (+8 more)

### Community 3 - "Community 3"
Cohesion: 0.1
Nodes (13): b(), d(), deleteCacheAndMetadata(), e(), et, f(), G, i (+5 more)

### Community 5 - "Community 5"
Cohesion: 0.24
Nodes (7): k(), m(), st(), T(), U(), v, y

### Community 6 - "Community 6"
Cohesion: 0.31
Nodes (15): parseMoneyString(), insertInstallment(), insertPayment(), isBlankRow(), isHeaderRow(), isTotalsRow(), main(), normalizePaymentMethod() (+7 more)

### Community 8 - "Community 8"
Cohesion: 0.36
Nodes (5): importCsvAction(), csvToRows(), handleImport(), parseCsv(), processFile()

## Knowledge Gaps
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cn()` connect `Community 4` to `Community 1`, `Community 2`?**
  _High betweenness centrality (0.088) - this node is a cross-community bridge._
- **Why does `parseMoney()` connect `Community 1` to `Community 8`, `Community 2`, `Community 6`?**
  _High betweenness centrality (0.079) - this node is a cross-community bridge._
- **Why does `parseMoneyString()` connect `Community 6` to `Community 1`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.09 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.11 - nodes in this community are weakly interconnected._
- **Should `Community 3` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._