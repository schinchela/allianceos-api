export interface DetectedSchedule {
  scheduleCode: string;
  scheduleName: string;
  statutoryRateText: string;
  totalGstRate: number | null;
}

const SCHEDULE_PATTERN =
  /Schedule\s+([IVXLC]+)[^\d]*(0\.25|1\.5|3|5|12|18|28|40)\s*%/giu;

export function detectSchedules(
  text: string,
): DetectedSchedule[] {
  return [
    ...text.matchAll(SCHEDULE_PATTERN),
  ].map((match) => ({
    scheduleCode: `SCHEDULE_${match[1] ?? ""}`,
    scheduleName: `Schedule ${match[1] ?? ""}`,
    statutoryRateText: `${match[2] ?? ""}%`,
    totalGstRate:
      Number.parseFloat(match[2] ?? "") ||
      null,
  }));
}
