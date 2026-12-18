export class AsyncEventQueue<T> {
  private readonly values: T[] = []
  private waiter: {
    resolve: (result: IteratorResult<T>) => void
    reject: (error: unknown) => void
  } | null = null
  private closed = false
  private failure: { error: unknown } | null = null

  push(value: T): void {
    if (this.closed) {
      return
    }
    if (this.waiter) {
      const waiter = this.waiter
      this.waiter = null
      waiter.resolve({ value, done: false })
      return
    }
    this.values.push(value)
  }

  fail(error: unknown): void {
    if (this.closed) {
      return
    }
    this.closed = true
    this.values.length = 0
    if (this.waiter) {
      const waiter = this.waiter
      this.waiter = null
      waiter.reject(error)
      return
    }
    this.failure = { error }
  }

  close(): void {
    if (this.closed) {
      return
    }
    this.closed = true
    this.values.length = 0
    if (this.waiter) {
      const waiter = this.waiter
      this.waiter = null
      waiter.resolve({ value: undefined as T, done: true })
    }
  }

  next(): Promise<IteratorResult<T>> {
    if (this.failure) {
      const { error } = this.failure
      this.failure = null
      return Promise.reject(error)
    }
    if (this.values.length > 0) {
      const value = this.values.shift() as T
      return Promise.resolve({ value, done: false })
    }
    if (this.closed) {
      return Promise.resolve({ value: undefined as T, done: true })
    }
    return new Promise((resolve, reject) => {
      this.waiter = { resolve, reject }
    })
  }
}
