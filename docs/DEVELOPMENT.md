# Incremental delivery
1. Migrate, seed and query sourced Canadian records. Test evidence and duplicate handling.
2. Verify geographic reference points before rendering MapLibre. Add themes, filters and profiles.
3. Add milestone feeds, Gantt, precision-aware revisions and documented delay reasons.
4. Research contractor portfolios and permits. Add company profiles and relationship graph.
5. Test historical reconstruction separately from knowledge playback. Aggregate by scope and currency.
6. Introduce permitted incremental collection, document extraction and review.
7. Add authenticated administration, watchlists and change notifications.
8. Benchmark the specified scale with isolated fixtures. Expand coverage and test mobile accessibility.

Run tests from backend with python -m pytest. Use a fresh disposable database when setting TEST_DATABASE_URL. Freeze migration inputs and create a new revision for each schema change.
