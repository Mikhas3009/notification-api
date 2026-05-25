import type { MetricLabels, Metrics } from '@application/ports/metrics.port.js';

export interface MetricEntry {
  readonly name: string;
  readonly labels: MetricLabels;
}

export class RecordingMetrics implements Metrics {
  public readonly increments: MetricEntry[] = [];

  public increment(name: string, labels: MetricLabels = {}): void {
    this.increments.push({ name, labels });
  }
}
