import { REPO_URL } from '../data.js'

const SNIPPET = `def strassen_parallel(A, B):
    # Base case: fall back to NumPy's optimized dot product
    if len(A) <= 128:
        return np.dot(A, B)

    # Split each matrix into four quadrants
    m = len(A) // 2
    A11, A12, A21, A22 = A[:m,:m], A[:m,m:], A[m:,:m], A[m:,m:]
    B11, B12, B21, B22 = B[:m,:m], B[:m,m:], B[m:,:m], B[m:,m:]

    executor = concurrent.futures.ThreadPoolExecutor(
        max_workers=os.cpu_count())

    # Strassen's 7 products, dispatched in parallel
    P1 = executor.submit(strassen_parallel, A11 + A22, B11 + B22)
    P2 = executor.submit(strassen_parallel, A21 + A22, B11)
    P3 = executor.submit(strassen_parallel, A11, B12 - B22)
    P4 = executor.submit(strassen_parallel, A11 - A21, B11 + B12)
    P5 = executor.submit(strassen_parallel, A11 + A12, B22)
    P6 = executor.submit(strassen_parallel, A21 - A11, B11 + B12)
    P7 = executor.submit(strassen_parallel, A12 - A22, B21 + B22)

    # Recombine quadrants of the result
    C = np.zeros((n, n))
    C[:m, :m] = P1.result() + P4.result() - P5.result() + P7.result()
    C[:m, m:] = P3.result() + P5.result()
    C[m:, :m] = P2.result() + P4.result()
    C[m:, m:] = P1.result() + P3.result() - P2.result() + P6.result()
    return C`

export default function Algorithm() {
  return (
    <>
      <div className="grid-2">
        <div className="card prose">
          <h2>Why Strassen&rsquo;s algorithm</h2>
          <p className="card-sub">Trading multiplications for additions</p>
          <p>
            Naive matrix multiplication of two n×n matrices costs{' '}
            <strong>O(n³)</strong>: eight recursive quadrant products per level.
            Strassen&rsquo;s 1969 insight was that seven cleverly chosen
            products suffice — the eighth is recoverable from additions and
            subtractions of the others.
          </p>
          <p>
            Recursing with 7 subproblems instead of 8 drops the complexity to{' '}
            <strong>
              O(n<sup>log₂7</sup>) ≈ O(n<sup>2.807</sup>)
            </strong>
            . At n = 4000 that exponent gap is roughly a 4× reduction in
            multiply operations — before any parallelism.
          </p>
          <p>
            The implementation switches to NumPy&rsquo;s optimized{' '}
            <code>np.dot</code> below 128×128, where recursion overhead would
            outweigh Strassen&rsquo;s savings — a standard hybrid cutoff.
          </p>
        </div>

        <div className="card prose">
          <h2>The parallel layer</h2>
          <p className="card-sub">Seven independent products, N cores</p>
          <p>
            Strassen&rsquo;s seven products P1–P7 have{' '}
            <strong>no data dependencies on each other</strong> — a natural fit
            for parallel execution. Each recursion level submits all seven to a{' '}
            <code>ThreadPoolExecutor</code> sized to the machine&rsquo;s core
            count, and the quadrants of the result are recombined once the
            futures resolve.
          </p>
          <p>
            Because the heavy lifting inside each task is NumPy&rsquo;s{' '}
            <code>np.dot</code> — which releases Python&rsquo;s GIL — threads
            achieve real parallel speedup despite being threads, not processes.
          </p>
          <p>
            The benchmarks quantify the trade-off this introduces:{' '}
            <strong>speedup saturates around 4–4.6×</strong> and memory rises
            with core count, since concurrent branches hold more intermediate
            submatrices alive at once.
          </p>
        </div>
      </div>

      <div className="card">
        <h2>Core implementation</h2>
        <p className="card-sub">
          <code className="inline-code">mainex2.py</code> — condensed; full
          source{' '}
          <a
            href={`${REPO_URL}/blob/master/mainex2.py`}
            target="_blank"
            rel="noreferrer"
          >
            on GitHub
          </a>
        </p>
        <pre className="code-block">{SNIPPET}</pre>
      </div>

      <div className="card prose">
        <h2>Design decisions</h2>
        <p className="card-sub">What the paper examines</p>
        <ul>
          <li>
            <strong>Hybrid base case (n ≤ 128):</strong> below the cutoff,
            constant factors dominate and vendor-tuned BLAS wins; above it,
            Strassen&rsquo;s exponent wins.
          </li>
          <li>
            <strong>Threads over processes:</strong> submatrices are shared
            with zero copying, and the GIL is not a bottleneck because NumPy
            releases it during computation.
          </li>
          <li>
            <strong>Measured, not assumed:</strong> rather than stopping at the
            asymptotic argument, the paper measures 48 size×core
            configurations to locate where parallelism stops paying — the
            dataset that later powers the ML runtime predictor.
          </li>
        </ul>
      </div>
    </>
  )
}
