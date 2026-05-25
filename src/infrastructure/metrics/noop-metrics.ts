import type { MetricLabels, Metrics } from '@application/ports/metrics.port.js';

export class NoopMetrics implements Metrics {
  public increment(_name: string, _labels?: MetricLabels): void {
    return;
  }
}
