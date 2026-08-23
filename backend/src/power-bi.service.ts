import { Injectable, Logger } from '@nestjs/common';

export type PowerBiEvent = {
  eventType: 'decision' | 'workflow';
  projectId: string;
  workflowRunId?: string;
  decisionId?: string;
  status: string;
  confidenceScore?: number;
  timestamp?: string;
};

@Injectable()
export class PowerBiService {
  private readonly logger = new Logger(PowerBiService.name);
  private readonly serviceUrl = process.env.BI_SERVICE_URL?.trim();

  publish(event: PowerBiEvent): void {
    if (!this.serviceUrl) return;

    void fetch(this.serviceUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source: 'spec-research-backend',
        ...event,
        timestamp: event.timestamp ?? new Date().toISOString(),
      }),
    })
      .then(async (response) => {
        if (response.ok) return;
        const message = await response.text();
        throw new Error(`${response.status} ${message}`);
      })
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : 'Unknown Power BI error';
        this.logger.warn(`Power BI event was not published: ${message}`);
      });
  }
}