// Benchmark data from Table 1 of the published paper (data/benchmarks.csv).
// cpu: seconds, mem: bytes.
export const BENCHMARKS = [
  { size: 1000, cores: 1, cpu: 1.1891, mem: 65740800 },
  { size: 1000, cores: 2, cpu: 0.3117, mem: 66027520 },
  { size: 1000, cores: 3, cpu: 0.2768, mem: 66187264 },
  { size: 1000, cores: 4, cpu: 0.2653, mem: 66330624 },
  { size: 1000, cores: 5, cpu: 0.2968, mem: 66473984 },
  { size: 1000, cores: 6, cpu: 0.2586, mem: 66535424 },
  { size: 1000, cores: 7, cpu: 0.2653, mem: 66621440 },
  { size: 1000, cores: 8, cpu: 0.2682, mem: 66625536 },
  { size: 1000, cores: 9, cpu: 0.3176, mem: 66740224 },
  { size: 1000, cores: 10, cpu: 0.2691, mem: 66678784 },
  { size: 1000, cores: 11, cpu: 0.2648, mem: 66625536 },
  { size: 1000, cores: 12, cpu: 0.2948, mem: 66658304 },
  { size: 2000, cores: 1, cpu: 6.5734, mem: 261578752 },
  { size: 2000, cores: 2, cpu: 1.676, mem: 262111232 },
  { size: 2000, cores: 3, cpu: 1.6412, mem: 262676480 },
  { size: 2000, cores: 4, cpu: 1.6956, mem: 263290880 },
  { size: 2000, cores: 5, cpu: 1.7118, mem: 264302592 },
  { size: 2000, cores: 6, cpu: 1.7241, mem: 265474048 },
  { size: 2000, cores: 7, cpu: 1.7038, mem: 259633152 },
  { size: 2000, cores: 8, cpu: 1.7003, mem: 266350592 },
  { size: 2000, cores: 9, cpu: 1.7072, mem: 266838016 },
  { size: 2000, cores: 10, cpu: 1.704, mem: 266166272 },
  { size: 2000, cores: 11, cpu: 1.6824, mem: 265703424 },
  { size: 2000, cores: 12, cpu: 1.8075, mem: 266137600 },
  { size: 3000, cores: 1, cpu: 45.0537, mem: 932950016 },
  { size: 3000, cores: 2, cpu: 10.2825, mem: 933908480 },
  { size: 3000, cores: 3, cpu: 10.4981, mem: 936275968 },
  { size: 3000, cores: 4, cpu: 10.3227, mem: 939130880 },
  { size: 3000, cores: 5, cpu: 10.5976, mem: 943161344 },
  { size: 3000, cores: 6, cpu: 11.6586, mem: 949678080 },
  { size: 3000, cores: 7, cpu: 12.4926, mem: 958349312 },
  { size: 3000, cores: 8, cpu: 12.1468, mem: 1010237440 },
  { size: 3000, cores: 9, cpu: 13.0432, mem: 960364544 },
  { size: 3000, cores: 10, cpu: 14.1401, mem: 961155072 },
  { size: 3000, cores: 11, cpu: 12.7129, mem: 951066624 },
  { size: 3000, cores: 12, cpu: 13.22, mem: 1009004544 },
  { size: 4000, cores: 1, cpu: 45.5194, mem: 1045123072 },
  { size: 4000, cores: 2, cpu: 11.0422, mem: 1045970944 },
  { size: 4000, cores: 3, cpu: 11.4267, mem: 1048141824 },
  { size: 4000, cores: 4, cpu: 10.8105, mem: 1050615808 },
  { size: 4000, cores: 5, cpu: 11.0731, mem: 1054691328 },
  { size: 4000, cores: 6, cpu: 11.83, mem: 1063211008 },
  { size: 4000, cores: 7, cpu: 12.9411, mem: 1069379584 },
  { size: 4000, cores: 8, cpu: 12.8612, mem: 1072705536 },
  { size: 4000, cores: 9, cpu: 12.6851, mem: 1147359232 },
  { size: 4000, cores: 10, cpu: 12.3758, mem: 1121927168 },
  { size: 4000, cores: 11, cpu: 12.6874, mem: 1096548352 },
  { size: 4000, cores: 12, cpu: 14.6256, mem: 1071583232 },
]

export const SIZES = [1000, 2000, 3000, 4000]

// Categorical slots follow the entity (matrix size), fixed order.
export const SIZE_COLORS = {
  1000: 'var(--series-1)',
  2000: 'var(--series-2)',
  3000: 'var(--series-3)',
  4000: 'var(--series-4)',
}

export function runtimeSeries() {
  return SIZES.map((size) => ({
    id: size,
    label: `${size}×${size}`,
    color: SIZE_COLORS[size],
    values: BENCHMARKS.filter((r) => r.size === size).map((r) => ({
      x: r.cores,
      y: r.cpu,
    })),
  }))
}

export function memorySeries() {
  return SIZES.map((size) => ({
    id: size,
    label: `${size}×${size}`,
    color: SIZE_COLORS[size],
    values: BENCHMARKS.filter((r) => r.size === size).map((r) => ({
      x: r.cores,
      y: r.mem / 1024 / 1024,
    })),
  }))
}

// Best (lowest) runtime per size vs the 1-core baseline.
export function speedupData() {
  return SIZES.map((size) => {
    const rows = BENCHMARKS.filter((r) => r.size === size)
    const base = rows.find((r) => r.cores === 1)
    const best = rows.reduce((a, b) => (b.cpu < a.cpu ? b : a))
    return {
      size,
      label: `${size}×${size}`,
      baseline: base.cpu,
      best: best.cpu,
      bestCores: best.cores,
      speedup: base.cpu / best.cpu,
    }
  })
}

// Speedup over the 1-core baseline for every (size, cores) cell.
export function speedupGrid() {
  return SIZES.map((size) => {
    const rows = BENCHMARKS.filter((r) => r.size === size)
    const base = rows.find((r) => r.cores === 1).cpu
    return {
      label: `${size}×${size}`,
      cells: rows.map((r) => ({
        x: r.cores,
        value: base / r.cpu,
        runtime: r.cpu,
      })),
    }
  })
}

// From ml/results/experiment_log.csv (seed 42, 60/20/20 split, 28 train rows).
export const ML_RESULTS = [
  {
    model: 'Random Forest',
    valRmse: 10.8244,
    valR2: 0.2575,
    testRmse: 10.7464,
    testR2: 0.1605,
    best: true,
  },
  {
    model: 'Gradient Boosting',
    valRmse: 10.7956,
    valR2: 0.2614,
    testRmse: 10.7485,
    testR2: 0.1601,
    best: false,
  },
  {
    model: 'Linear Regression',
    valRmse: 10.1807,
    valR2: 0.3432,
    testRmse: 11.4873,
    testR2: 0.0407,
    best: false,
  },
]

export const ML_FEATURES = [
  {
    name: 'matrix_size',
    why: 'Raw problem size — the dominant driver of runtime.',
  },
  {
    name: 'n_cores',
    why: 'Parallelism level used for the run.',
  },
  {
    name: 'log₂(matrix_size)',
    why: 'Linearizes the recursive O(n^2.807) growth for the linear model.',
  },
  {
    name: '1 / n_cores',
    why: 'Encodes the Amdahl-style shape of parallel speedup — returns diminish, they never scale linearly.',
  },
]

export const REPO_URL =
  'https://github.com/khalilshots/Large-Matrix-Multiplication-Algorithms'
export const DOI_URL = 'https://doi.org/10.1145/3631908.3631910'
