import numpy as np
import concurrent.futures 
import os
import time

def strassen_parallel(A, B):
    # Base case: If the matrices are small enough, perform standard matrix multiplication
    if len(A) <= 128:
        return np.dot(A, B)

    # Splitting the matrices into submatrices
    n = len(A)
    m = n // 2 # divide the matrix into  2 parts using lists
    A11 = A[:m, :m] #the first 2 rows and the first two columns
    A12 = A[:m, m:] #the first 2 rows and the last two columns
    A21 = A[m:, :m] #the last 2 rows and the first two columns
    A22 = A[m:, m:] #the last 2 rows and the last two columns
    B11 = B[:m, :m]
    B12 = B[:m, m:]
    B21 = B[m:, :m]
    B22 = B[m:, m:]

    # Creating a thread pool executor with the number of available cores
    executor = concurrent.futures.ThreadPoolExecutor(max_workers=os.cpu_count())
    """class that represents a pool of worker threads 
    which takes the optional argument of the maximum workers
    which is equal to the number of CPU cores on
    """

    #Performing matrix multiplication in parallel on submatrices
    P1 = executor.submit(strassen_parallel, A11 + A22, B11 + B22)
    P2 = executor.submit(strassen_parallel, A21 + A22, B11)
    P3 = executor.submit(strassen_parallel, A11, B12 - B22)
    P4 = executor.submit(strassen_parallel, A11 - A21, B11 + B12)
    P5 = executor.submit(strassen_parallel, A11 + A12, B22)
    P6 = executor.submit(strassen_parallel, A21 - A11, B11 + B12)
    P7 = executor.submit(strassen_parallel, A12 - A22, B21 + B22)

    # Combining the submatrices to get the resulting matrix
    C = np.zeros((n, n))
    C[:m, :m] = P1.result() + P4.result() - P5.result() + P7.result()
    C[:m, m:] = P3.result() + P5.result()
    C[m:, :m] = P2.result() + P4.result()
    C[m:, m:] = P1.result() + P3.result() - P2.result() + P6.result()

    return C



# Test the parallel Strassen's algorithm
if __name__ == '__main__': #mandatory in multiprocessing or such cases

    start = time.time()
    A = np.random.randint(0, 10, size=(1000, 1000))
    B = np.random.randint(0, 10, size=(1000, 1000))

    result = strassen_parallel(A, B)
    end = time.time()
    #np.set_printoptions(threshold=np.inf)  # Set the print options to display all array elements
    
    
    print(result) # values will be shown in scientific notation format
    print("CPU USAGE: ", end-start) 
    #represents the elapsed time in seconds that the CPU was actively executing the code
