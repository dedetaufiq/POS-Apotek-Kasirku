// =========================================================================
// fefo_utils.js — Helper Status Kedaluwarsa Batch & FEFO (v35)
// =========================================================================
window.fefoStatusFromDays = function (daysLeft, warnDaysOverride = null) {
  if (daysLeft === null || daysLeft === undefined || Number.isNaN(Number(daysLeft))) return 'Tanpa ED';
  const d = Number(daysLeft);
  const wDays = Math.max(7, Number(warnDaysOverride ?? (typeof state !== 'undefined' ? state?.settings?.edWarningDays : 90)) || 90);
  const warnUpper = Math.max(180, wDays * 2);
  if (d < 0) return 'ED';
  if (d <= wDays) return '<3 bln';
  if (d <= warnUpper) return '3–6 bln';
  return 'Aman';
};
