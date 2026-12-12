/**
 * VO2 max reference values from the FRIEND Registry (Fitness Registry and the
 * Importance of Exercise National Database), in mL/kg/min.
 *
 * Source: Kaminsky LA, Arena R, Myers J. "Reference Standards for
 * Cardiorespiratory Fitness Measured With Cardiopulmonary Exercise Testing."
 * Mayo Clin Proc. 2015;90(11):1515-1523. Table 3, "Sex-Specific Percentiles
 * for CRF From Treadmill Exercise Tests With Measured VO2max" (FRIEND rows).
 * Full text: https://pmc.ncbi.nlm.nih.gov/articles/PMC4919021/
 * 7,783 maximal treadmill tests, adults aged 20-79 without cardiovascular disease.
 *
 * Why percentiles instead of a decline curve: VO2 max does not decline like
 * strength. Running a VO2 goal backward through the strength curve produced
 * impossible targets (over 120 for some users; the highest values ever
 * reported in elite athletes are in the 90s). Keeping a person's percentile
 * for their age and sex can never produce a value nobody has.
 *
 * Limits of this data (see docs/design-plan.md):
 * - It stops at 79. Ages 80+ use the 70-79 row, which overstates what is
 *   typical at 90. Today's target, the number people train toward, is not
 *   affected unless today's age is over 79.
 * - It is cross-sectional (different people at different ages). Fleg et al.
 *   2005 (Circulation, PMID 16043637) found real decline speeds up after 70,
 *   so late-life goals may read slightly generous.
 */

export type Vo2Sex = 'male' | 'female';

/** Percentile columns in the source table. */
const PERCENTILES = [5, 10, 25, 50, 75, 90, 95] as const;

/** Midpoint of each age decade in the source table: 20-29, 30-39, ... 70-79. */
const DECADE_MIDPOINTS = [25, 35, 45, 55, 65, 75] as const;

/** Rows match DECADE_MIDPOINTS; columns match PERCENTILES. */
const FRIEND_2015: Record<Vo2Sex, number[][]> = {
  male: [
    [29.0, 32.1, 40.1, 48.0, 55.2, 61.8, 66.3], // 20-29
    [27.2, 30.2, 35.9, 42.4, 49.2, 56.5, 59.8], // 30-39
    [24.2, 26.8, 31.9, 37.8, 45.0, 52.1, 55.6], // 40-49
    [20.9, 22.8, 27.1, 32.6, 39.7, 45.6, 50.7], // 50-59
    [17.4, 19.8, 23.7, 28.2, 34.5, 40.3, 43.0], // 60-69
    [16.3, 17.1, 20.4, 24.4, 30.4, 36.6, 39.7], // 70-79
  ],
  female: [
    [21.7, 23.9, 30.5, 37.6, 44.7, 51.3, 56.0], // 20-29
    [19.0, 20.9, 25.3, 30.2, 36.1, 41.4, 45.8], // 30-39
    [17.0, 18.8, 22.1, 26.7, 32.4, 38.4, 41.7], // 40-49
    [16.0, 17.3, 19.9, 23.4, 27.6, 32.0, 35.9], // 50-59
    [13.4, 14.6, 17.2, 20.0, 23.8, 27.0, 29.4], // 60-69
    [13.1, 13.6, 15.6, 18.3, 20.8, 23.1, 24.1], // 70-79
  ],
};

/** Linear interpolation of y at x along sorted xs/ys, clamped at both ends. */
function interp(x: number, xs: readonly number[], ys: readonly number[]): number {
  if (x <= xs[0]) return ys[0];
  if (x >= xs[xs.length - 1]) return ys[ys.length - 1];
  const i = xs.findIndex((v) => v >= x);
  const t = (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
  return ys[i - 1] + t * (ys[i] - ys[i - 1]);
}

/** The percentile row for one sex at any age, interpolated between decades. */
function rowAtAge(age: number, sex: Vo2Sex): number[] {
  const table = FRIEND_2015[sex];
  return PERCENTILES.map((_, col) =>
    interp(age, DECADE_MIDPOINTS, table.map((row) => row[col]))
  );
}

/**
 * VO2 max at a given percentile for an age and sex. Percentiles are clamped
 * to the table's 5th-95th range, which keeps every target realistic.
 * Sex unknown (null) averages the men's and women's values.
 */
export function vo2AtPercentile(age: number, sex: Vo2Sex | null, percentile: number): number {
  if (sex === null) {
    return (vo2AtPercentile(age, 'male', percentile) + vo2AtPercentile(age, 'female', percentile)) / 2;
  }
  return interp(percentile, PERCENTILES, rowAtAge(age, sex));
}

/** The percentile a VO2 max value sits at for an age and sex (clamped 5-95). */
export function vo2Percentile(value: number, age: number, sex: Vo2Sex | null): number {
  if (sex === null) {
    return (vo2Percentile(value, age, 'male') + vo2Percentile(value, age, 'female')) / 2;
  }
  return interp(value, rowAtAge(age, sex), PERCENTILES);
}
