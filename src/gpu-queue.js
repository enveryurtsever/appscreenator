/**
 * GPU Concurrency Slot & Background Job Queue
 * -------------------------------------------
 * Ensures strictly ONE heavy AI process (FLUX or LLM) occupies the GPU/unified memory at a time
 * on Apple Silicon (16 GB limit).
 */

class GpuJobQueue {
  constructor() {
    this.queue = [];
    this.isProcessing = false;
    this.currentJob = null;
    this.subscribers = new Map(); // jobId -> [callbacks]
  }

  enqueue(jobFn, metadata = {}) {
    const jobId = `job_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const jobRecord = {
      id: jobId,
      metadata,
      status: 'pending',
      progress: 0,
      createdAt: Date.now()
    };

    return new Promise((resolve, reject) => {
      this.queue.push({
        id: jobId,
        jobFn,
        resolve,
        reject,
        record: jobRecord
      });
      this._processNext();
    });
  }

  async _processNext() {
    if (this.isProcessing || this.queue.length === 0) return;

    this.isProcessing = true;
    const current = this.queue.shift();
    this.currentJob = current.record;
    current.record.status = 'running';
    this._notify(current.id, { status: 'running', progress: 0 });

    try {
      const result = await current.jobFn((progress, message) => {
        current.record.progress = progress;
        current.record.message = message;
        this._notify(current.id, { status: 'running', progress, message });
      });
      current.record.status = 'completed';
      current.record.progress = 100;
      this._notify(current.id, { status: 'completed', progress: 100, result });
      current.resolve(result);
    } catch (err) {
      current.record.status = 'failed';
      current.record.error = err.message;
      this._notify(current.id, { status: 'failed', error: err.message });
      current.reject(err);
    } finally {
      this.isProcessing = false;
      this.currentJob = null;
      this._processNext();
    }
  }

  subscribe(jobId, callback) {
    if (!this.subscribers.has(jobId)) {
      this.subscribers.set(jobId, []);
    }
    this.subscribers.get(jobId).push(callback);
  }

  _notify(jobId, data) {
    const listeners = this.subscribers.get(jobId) || [];
    for (const cb of listeners) {
      try {
        cb(data);
      } catch (e) {
        // Ignore subscriber errors
      }
    }
  }

  getStatus() {
    return {
      busy: this.isProcessing,
      pendingCount: this.queue.length,
      currentJob: this.currentJob
    };
  }
}

export const gpuQueue = new GpuJobQueue();
