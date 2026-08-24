/**
 * Forecasting — predict available & recoverable beds for hourOffset [2, 6, 12, 24].
 *
 * Uses simple linear extrapolation:
 *  - discharge rate estimated from timeline events (count of "Patient discharged" events
 *    in the last 24h, divided by 24h) → bedRecoveryRatePerHour
 *  - assumed admissions demand = 1.5 beds/hour
 *  - resolution rate (recoverable → available) = 1.5 beds/hour at current staffing
 *
 * Critical threshold = 5 available beds.
 *
 * Side effect: saves CapacityPrediction records (replaces prior rows for the same offset).
 */

import { db } from '@/lib/db';
import type { ForecastPoint } from '@/types';
import { computeCapacityMetrics } from './capacity';

const OFFSETS = [2, 6, 12, 24];
const ADMISSIONS_PER_HOUR = 1.5;
const RESOLUTION_RATE_PER_HOUR = 1.5;

export async function computeForecast(): Promise<ForecastPoint[]> {
  const metrics = await computeCapacityMetrics();

  // Estimate historical discharge rate over last 24h from timeline events
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const dischargeEvents = await db.timelineEvent.findMany({
    where: {
      timestamp: { gte: since },
      event: { contains: 'discharged' },
    },
  });
  // discharge rate per hour (use 1.5 as floor for stability)
  const dischargeRatePerHour = Math.max(0.8, dischargeEvents.length / 24);

  const points: ForecastPoint[] = [];

  for (const h of OFFSETS) {
    // Predicted available = current available + (discharges over h hours) - (admissions over h hours)
    const predictedAvailableBeds = Math.max(
      0,
      Math.round(metrics.availableBeds + dischargeRatePerHour * h - ADMISSIONS_PER_HOUR * h)
    );
    // Predicted recoverable = current recoverable - (resolutions over h hours)
    //   plus a small inbound from new discharges becoming ready (assume 0.5/hr)
    const predictedRecoverableBeds = Math.max(
      0,
      Math.round(metrics.recoverableBeds - RESOLUTION_RATE_PER_HOUR * h + 0.5 * h)
    );

    points.push({
      hourOffset: h,
      availableBeds: metrics.availableBeds,
      recoverableBeds: metrics.recoverableBeds,
      predictedAvailableBeds,
      predictedRecoverableBeds,
    });

    // Persist (delete prior rows for this offset, then insert)
    await db.capacityPrediction.deleteMany({ where: { hourOffset: h } });
    await db.capacityPrediction.create({
      data: {
        hourOffset: h,
        availableBeds: metrics.availableBeds,
        recoverableBeds: metrics.recoverableBeds,
        predictedAvailableBeds,
        predictedRecoverableBeds,
      },
    });
  }

  return points;
}

export const CRITICAL_THRESHOLD_BEDS = 5;
