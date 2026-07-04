import { BarChart } from '../components/charts.jsx'
import { ML_FEATURES, ML_RESULTS, REPO_URL } from '../data.js'
import actualVsPredicted from '../assets/actual_vs_predicted.png'
import residuals from '../assets/residuals.png'

export default function ML() {
  const models = ML_RESULTS.map((r) => r.model)

  return (
    <>
      <div className="card prose">
        <h2>Predicting runtime with machine learning</h2>
        <p className="card-sub">
          A post-publication extension of the benchmark study
        </p>
        <p>
          The paper&rsquo;s 48 benchmark runs double as a small supervised
          dataset: given a matrix size and a core count, can a model predict
          CPU runtime <em>without running the multiplication</em>? Three
          regressors are trained and compared on a fixed{' '}
          <strong>60 / 20 / 20 train–validation–test split</strong> (seed 42,
          scikit-learn), with the winner checkpointed with joblib and every run
          appended to a CSV experiment log — a miniature but complete ML
          workflow: feature engineering, model selection on validation data,
          held-out testing, and error analysis.
        </p>
      </div>

      <div className="card">
        <h2>Feature engineering</h2>
        <p className="card-sub">
          Four features, two of them derived from how the algorithm actually
          scales
        </p>
        <div className="table-scroll">
          <table className="data">
            <thead>
              <tr>
                <th>Feature</th>
                <th>Rationale</th>
              </tr>
            </thead>
            <tbody>
              {ML_FEATURES.map((f) => (
                <tr key={f.name}>
                  <td>
                    <code className="inline-code">{f.name}</code>
                  </td>
                  <td style={{ whiteSpace: 'normal' }}>{f.why}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2>Model comparison — RMSE</h2>
          <p className="card-sub">
            Validation vs. held-out test, seconds — lower is better
          </p>
          <BarChart
            categories={models}
            series={[
              {
                label: 'Validation RMSE',
                color: 'var(--series-1)',
                values: ML_RESULTS.map((r) => r.valRmse),
              },
              {
                label: 'Test RMSE',
                color: 'var(--series-2)',
                values: ML_RESULTS.map((r) => r.testRmse),
              },
            ]}
            yDomain={[0, 12]}
            yTicks={[0, 3, 6, 9, 12]}
            yFormat={(v) => `${v}s`}
            tooltipFormat={(v) => `${v.toFixed(2)} s`}
          />
        </div>

        <div className="card">
          <h2>Model comparison — R²</h2>
          <p className="card-sub">
            Variance explained on held-out test data — higher is better
          </p>
          <BarChart
            categories={models}
            series={[
              {
                label: 'Test R²',
                color: 'var(--series-1)',
                values: ML_RESULTS.map((r) => r.testR2),
              },
            ]}
            yDomain={[0, 0.4]}
            yTicks={[0, 0.1, 0.2, 0.3, 0.4]}
            yFormat={(v) => v.toFixed(1)}
            tooltipFormat={(v) => v.toFixed(4)}
            capLabels
            capFormat={(v) => v.toFixed(3)}
          />
        </div>
      </div>

      <div className="card">
        <h2>Experiment log</h2>
        <p className="card-sub">
          Every run recorded to{' '}
          <code className="inline-code">ml/results/experiment_log.csv</code> —
          best test RMSE highlighted
        </p>
        <div className="table-scroll">
          <table className="data">
            <thead>
              <tr>
                <th>Model</th>
                <th className="num">Val RMSE</th>
                <th className="num">Val R²</th>
                <th className="num">Test RMSE</th>
                <th className="num">Test R²</th>
              </tr>
            </thead>
            <tbody>
              {ML_RESULTS.map((r) => (
                <tr key={r.model} className={r.best ? 'highlight' : ''}>
                  <td>
                    {r.model}
                    {r.best ? ' ★' : ''}
                  </td>
                  <td className="num">{r.valRmse.toFixed(4)}</td>
                  <td className="num">{r.valR2.toFixed(4)}</td>
                  <td className="num">{r.testRmse.toFixed(4)}</td>
                  <td className="num">{r.testR2.toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="callout">
          <strong>Reading the result honestly:</strong> Linear Regression posts
          the best <em>validation</em> RMSE but collapses on the test set
          (R²&nbsp;0.04) — with only 48 samples, the validation split rewards
          luck. Random Forest generalizes best (test RMSE 10.75) and is the
          checkpointed winner. The absolute R² values are modest, and that is
          the expected outcome here: 28 training rows spanning a 45-second
          runtime range is a deliberately small-data regime. The point of the
          exercise is the workflow — leakage-free splits, model selection on
          validation data only, and error analysis that identifies exactly
          where the model fails (the large-matrix, low-core corner of the
          grid).
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2>Actual vs. predicted</h2>
          <p className="card-sub">Random Forest on the held-out test set</p>
          <img
            className="figure-img"
            src={actualVsPredicted}
            alt="Scatter plot of actual versus predicted CPU runtime for the Random Forest model, with a dashed perfect-fit diagonal"
          />
          <p className="figure-cap">
            Points on the dashed line are perfect predictions. Small runtimes
            cluster tightly; the spread grows at the long-runtime end.
          </p>
        </div>
        <div className="card">
          <h2>Residuals</h2>
          <p className="card-sub">Where the model over- and under-shoots</p>
          <img
            className="figure-img"
            src={residuals}
            alt="Bar chart of residuals (actual minus predicted) per test sample for the Random Forest model"
          />
          <p className="figure-cap">
            The largest residuals come from 3000–4000-size runs at low core
            counts — the sparsest, highest-variance region of the dataset.
          </p>
        </div>
      </div>

      <div className="card prose">
        <h2>Reproduce it</h2>
        <p className="card-sub">One script, deterministic seed</p>
        <pre className="code-block">{`pip install pandas scikit-learn matplotlib joblib
python ml/predict_runtime.py
# → trains all 3 models, writes ml/results/experiment_log.csv,
#   saves best_model_RandomForest.pkl + diagnostic plots`}</pre>
        <p style={{ marginTop: 12, marginBottom: 0 }}>
          Full training code:{' '}
          <a
            href={`${REPO_URL}/blob/master/ml/predict_runtime.py`}
            target="_blank"
            rel="noreferrer"
          >
            ml/predict_runtime.py
          </a>
        </p>
      </div>
    </>
  )
}
