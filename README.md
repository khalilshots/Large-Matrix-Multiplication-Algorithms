# Parallel Strassen's Matrix Multiplication

**Published under IEEE ACM ICACS 2023**
DOI: [10.1145/3631908.3631910](https://doi.org/10.1145/3631908.3631910)

Implementation of Strassen's matrix multiplication algorithm parallelized across CPU cores, with a follow-up ML component that predicts runtime from matrix size and core count.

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

## Paper & Slides

- [`ICACS 2023-2.pdf`](ICACS 2023-2.pdf) — Published paper
- [`Khalil Mouhah-CS0019 + Khalil.pptx`](Khalil Mouhah-CS0019 + Khalil.pptx) — Conference presentation slides

## ML Extension

After the original publication, a machine learning layer was added to predict execution time given matrix size and number of cores. Three models were compared:

- **Random Forest** (best performer)
- **Gradient Boosting**
- **Linear Regression**

Features used: matrix size, core count, log₂(matrix size), 1/cores. The best model checkpoint is saved at `ml/results/best_model_RandomForest.pkl`.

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

> Mouhah, K. et al. "Parallel Strassen's Matrix Multiplication." *ICACS 2023*, ACM, 2023. https://doi.org/10.1145/3631908.3631910

## License

MIT — see [LICENSE](LICENSE).
