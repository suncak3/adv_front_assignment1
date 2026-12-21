# Performance comparison

Generated 2026-12-21T13:49:08.439Z by perf/compare.mjs. Values are medians; "Improvement" compares the last column with the first (positive = better).

## Rendering and interaction (5000 rows, perf/bench.mjs)

### Initial render of the explorer

| Metric | baseline | s1-memo | s2-virtual | optimized | Improvement |
|---|---:|---:|---:|---:|---:|
| Table painted after navigation, ms | 4,927 | 4,440 | 1,129 | 1,318 | 73.3% |
| React render of the table (Profiler), ms | 663.6 | 657.8 | 27.6 | 26.6 | 96.0% |
| Total Blocking Time during load, ms | 3,349 | 3,006 | 1 | 1 | 100.0% |
| Longest task, ms | 2,081 | 2,172 | 51 | 51 | 97.5% |
| Grid rows rendered | 5,000 | 5,000 | 18 | 18 | 99.6% |
| DOM nodes | 174,326 | 174,326 | 1,096 | 1,092 | 99.4% |
| JS heap after GC, MB | 49.5 | 50.4 | 9.2 | 8.7 | 82.4% |

### Typing a 7-letter search query

| Metric | baseline | s1-memo | s2-virtual | optimized | Improvement |
|---|---:|---:|---:|---:|---:|
| Worst interaction latency (INP), ms | 1,368 | 176 | 16 | 16 | 98.8% |
| Mean interaction latency, ms | 459 | 96 | 16 | 16 | 96.5% |
| Total Blocking Time, ms | 1,917 | 131 | 0 | 0 | 100.0% |
| React commit time, total ms | 741.6 | 42.2 | 36.3 | 38.0 | 94.9% |
| Row component renders | 10,323 | 0 | 23 | 23 | 99.8% |

### Clearing the search (all rows come back)

| Metric | baseline | s1-memo | s2-virtual | optimized | Improvement |
|---|---:|---:|---:|---:|---:|
| Worst interaction latency, ms | 3,288 | 24 | 0 | 16 | 99.5% |
| Total Blocking Time, ms | 2,881 | 304 | 0 | 0 | 100.0% |
| React commit time, ms | 532.6 | 567.6 | 7.5 | 6.9 | 98.7% |
| Row component renders | 5,000 | 4,866 | 18 | 18 | 99.6% |

### Selecting a row

| Metric | baseline | s1-memo | s2-virtual | optimized | Improvement |
|---|---:|---:|---:|---:|---:|
| Interaction latency, ms | 1,408 | 232 | 24 | 24 | 98.3% |
| React commit time, ms | 403.6 | 6.9 | 1.4 | 1.2 | 99.7% |
| Row component renders | 5,000 | 1 | 1 | 1 | 100.0% |

### Flagging a row

| Metric | baseline | s1-memo | s2-virtual | optimized | Improvement |
|---|---:|---:|---:|---:|---:|
| Interaction latency, ms | 1,192 | 144 | 16 | 16 | 98.7% |
| React commit time, ms | 265.7 | 3.8 | 0.9 | 0.7 | 99.7% |
| Row component renders | 5,000 | 1 | 1 | 1 | 100.0% |

### Sorting by reliability

| Metric | baseline | s1-memo | s2-virtual | optimized | Improvement |
|---|---:|---:|---:|---:|---:|
| Interaction latency, ms | 3,520 | 2,064 | 40 | 32 | 99.1% |
| Total Blocking Time, ms | 3,028 | 1,855 | 0 | 0 | 100.0% |
| React commit time, ms | 221.5 | 10.5 | 6.4 | 6.5 | 97.1% |
| Row component renders | 5,000 | 0 | 17 | 17 | 99.7% |

### Scrolling the grid (120 steps of 140 px)

| Metric | baseline | s1-memo | s2-virtual | optimized | Improvement |
|---|---:|---:|---:|---:|---:|
| Average frame time, ms | 41.6 | 37.6 | 8.6 | 9.5 | 77.2% |
| 95th percentile frame time, ms | 112.7 | 99.5 | 10.6 | 13.1 | 88.4% |
| Frames longer than 50 ms | 30 | 30 | 0 | 0 | 100.0% |
| Long-task time while scrolling, ms | 3,025 | 2,765 | 0 | 0 | 100.0% |

### Opening the insight charts

| Metric | baseline | s1-memo | s2-virtual | optimized | Improvement |
|---|---:|---:|---:|---:|---:|
| Interaction latency, ms | 1,232 | 136 | 16 | 24 | 98.1% |
| Total Blocking Time, ms | 962 | 79 | 49 | 58 | 94.0% |
| React commit time, ms | 305.1 | 103.5 | 124.1 | 125.6 | 58.8% |

## Scaling with dataset size (worst typing latency / load TBT, ms)

| Rows | baseline | s1-memo | s2-virtual | optimized |
|---:|---:|---:|---:|---:|
| 2,000 | 920 / 3,155 | – | – | 16 / 0 |
| 5,000 | 1,368 / 3,349 | 176 / 3,006 | 16 / 1 | 16 / 1 |
| 10,000 | 3,336 / 8,003 | – | – | 16 / 23 |

## Loading (Lighthouse, mobile preset, median of runs)

### /login

| Metric | baseline | s1-memo | s2-virtual | optimized | Improvement |
|---|---:|---:|---:|---:|---:|
| Performance score | 95 | 97 | 97 | 100 | 5.3% |
| First Contentful Paint, ms | 755 | 755 | 754 | 759 | -0.5% |
| Largest Contentful Paint, ms | 755 | 755 | 754 | 759 | -0.5% |
| Total Blocking Time, ms | 252 | 206 | 183 | 69 | 72.6% |
| Speed Index, ms | 789 | 788 | 754 | 759 | 3.8% |
| JavaScript transferred, KB | 257.8 | 258.0 | 263.9 | 137.6 | 46.6% |
| Unused JavaScript, KB | 178.6 | 178.7 | 184.3 | 62.1 | 65.2% |
| Main-thread work, ms | 1,048 | 1,002 | 949 | 848 | 19.0% |

### /explorer

| Metric | baseline | s1-memo | s2-virtual | optimized | Improvement |
|---|---:|---:|---:|---:|---:|
| Performance score | 65 | 65 | 90 | 93 | 43.1% |
| First Contentful Paint, ms | 752 | 754 | 753 | 753 | -0.0% |
| Largest Contentful Paint, ms | 2,900 | 2,900 | 2,901 | 2,796 | 3.6% |
| Total Blocking Time, ms | 8,456 | 6,658 | 266 | 173 | 98.0% |
| Speed Index, ms | 2,907 | 2,045 | 1,399 | 1,080 | 62.8% |
| JavaScript transferred, KB | 257.8 | 258.0 | 263.9 | 149.3 | 42.1% |
| Unused JavaScript, KB | 164.9 | 165.1 | 167.4 | 48.1 | 70.8% |
| Main-thread work, ms | 15,275 | 12,295 | 1,403 | 1,327 | 91.3% |

## Bundle (perf/bundle.mjs)

### Production build

| Metric | baseline | s1-memo | s2-virtual | optimized | Improvement |
|---|---:|---:|---:|---:|---:|
| JS chunks | 1 | 1 | 1 | 26 | -2500.0% |
| Initial JS (raw), KB | 866.7 | 867.0 | 884.1 | 419.1 | 51.6% |
| Initial JS (gzip), KB | 257.5 | 257.8 | 263.7 | 136.6 | 47.0% |
| Total JS (gzip), KB | 257.5 | 257.8 | 263.7 | 275.2 | -6.9% |
| Largest chunk (gzip), KB | 257.5 | 257.8 | 263.7 | 106.2 | 58.8% |

