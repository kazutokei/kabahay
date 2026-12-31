import { openDb } from './db'
import type { Report } from './reports'

/**
 * Where reports are sent. A real server must treat the report id as the key,
 * so sending the same report twice leaves one record.
 */
export interface ReportServer {
  deliver(report: Report): Promise<{ id: string }>
}

/** Version 1: a pretend server on the same device. Nothing leaves the phone. */
export const simulatedServer: ReportServer = {
  async deliver(report) {
    await (await openDb()).put('server', report)
    return { id: report.id }
  },
}
