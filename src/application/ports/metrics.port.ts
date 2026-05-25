export type MetricLabels = Record<string, string>;

export interface Metrics {
  increment(name: string, labels?: MetricLabels): void;
}
