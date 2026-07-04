# Large Matrix Multiplication Algorithms: Analysis and Comparison

**Large Matrix Multiplication Algorithms: Analysis and Comparison**
**Published at ACM ICACS 2023 — Larissa, Greece, October 19–21, 2023**
DOI: [10.1145/3631908.3631910](https://doi.org/10.1145/3631908.3631910)

Implementation of Strassen's matrix multiplication algorithm parallelized across CPU cores, with a follow-up ML component that predicts runtime from matrix size and core count.

## 🌐 Interactive Showcase

An interactive React site presents the algorithm, benchmark charts, and the ML experiment results:

**[khalilshots.github.io/Large-Matrix-Multiplication-Algorithms](https://khalilshots.github.io/Large-Matrix-Multiplication-Algorithms/)**

Source lives in [`site/`](site/) and deploys to GitHub Pages automatically (one-time setup: repository **Settings → Pages → Source → GitHub Actions**). To run it locally: `cd site && npm install && npm run dev`.

---

## Files

| File | Description |
|------|-------------|
| `mainex2.py` | Core implementation — Strassen's algorithm with parallel execution and timing |
| `calculate.py` | Computes the worst-case Big-O for the implemented algorithm |
| `CPU#.py` | Utility to report the number of available CPU cores on your machine |
| `data/benchmarks.csv` | Benchmark dataset collected from the experiments in the paper |
| `ml/predict_runtime.py` | ML models (Random Forest, Gradient Boosting, Linear Regression) trained to predict CPU runtime from matrix size and core count |
| `ml/results/` | Experiment logs, trained model checkpoint, and diagnostic plots |
| `site/` | Interactive React showcase of the algorithm, benchmarks, and ML results |

## Paper & Slides

- [`ICACS 2023-2.pdf`](ICACS 2023-2.pdf) — Published paper
- [`Khalil Mouhah-CS0019 + Khalil.pptx`](Khalil Mouhah-CS0019 + Khalil.pptx) — Conference presentation slides

## ML Extension

After the original publication, a machine learning layer was added to predict execution time given matrix size and number of cores. Three models were compared:

- **Random Forest** (best performer)
- **Gradient Boosting**
- **Linear Regression**

Features used: matrix size, core count, log₂(matrix size), 1/cores. The best model checkpoint is saved at `ml/results/best_model_RandomForest.pkl`.

## Benchmark Results

From Table 1 of the published paper — CPU execution time (seconds), 1 core vs. best core:

| Matrix Size | 1 Core (s) | Best Core | Best Time (s) | Speedup |
|-------------|------------|-----------|---------------|---------|
| 1000×1000   | 1.1891     | 6 cores   | 0.2586        | **4.6×** |
| 2000×2000   | 6.5734     | 2 cores   | 1.6760        | **3.9×** |
| 3000×3000   | 45.0537    | 2 cores   | 10.2825       | **4.4×** |
| 4000×4000   | 45.5194    | 4 cores   | 10.8105       | **4.2×** |

> Note: Memory usage scales proportionally with core count due to thread overhead — from ~65MB at 1000×1000 to ~1GB at 4000×4000. Full data in `data/benchmarks.csv`.

## Usage

```bash
# Run the main Strassen parallel implementation
python mainex2.py

# Check available CPUs
python CPU#.py

# Train / evaluate the ML runtime predictor
python ml/predict_runtime.py
```

## Citation

If you use this work, please cite the original paper:

> Mouhah, K. et al. "Large Matrix Multiplication Algorithms: Analysis and Comparison." *ICACS 2023*, ACM, 2023. https://doi.org/10.1145/3631908.3631910


## License

MIT — see [LICENSE](LICENSE).
