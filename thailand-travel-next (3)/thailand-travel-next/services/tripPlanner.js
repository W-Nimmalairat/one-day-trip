const TIME_WINDOWS = {
  morning: { start: '08:00', end: '13:00', maxStops: 3 },
  afternoon: { start: '13:00', end: '18:00', maxStops: 3 },
  full_day: { start: '08:00', end: '18:00', maxStops: 5 }
};

function distanceKm(a, b) {
  const rad = (n) => (n * Math.PI) / 180;
  const earthKm = 6371;
  const dLat = rad(Number(b.latitude) - Number(a.latitude));
  const dLng = rad(Number(b.longitude) - Number(a.longitude));
  const lat1 = rad(Number(a.latitude));
  const lat2 = rad(Number(b.latitude));
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return earthKm * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function timeToMinutes(value) {
  if (!value) return null;
  if (value instanceof Date) return value.getUTCHours() * 60 + value.getUTCMinutes();
  const match = String(value).match(/(\d{1,2}):(\d{2})/);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

function isAvailable(place, window) {
  const opens = timeToMinutes(place.openTime ?? place.open_time);
  const closes = timeToMinutes(place.closeTime ?? place.close_time);
  if (opens === null || closes === null) return true;
  const windowStart = timeToMinutes(window.start);
  const windowEnd = timeToMinutes(window.end);
  return opens <= windowEnd - 60 && closes >= windowStart + 60;
}

function buildDynamicTrip(start, candidates, options = {}) {
  const window = TIME_WINDOWS[options.timeWindow] || TIME_WINDOWS.full_day;
  const radiusKm = Math.min(Math.max(Number(options.radiusKm || 35), 1), 100);
  const preferred = new Set((options.categoryIds || []).map(Number));
  const pool = candidates
    .filter((p) => p.id !== start.id && p.status === 'open' && isAvailable(p, window))
    .map((p) => ({ ...p, distance_km: Number(distanceKm(start, p).toFixed(2)) }))
    .filter((p) => p.distance_km <= radiusKm);

  const chosen = [];
  const usedCategories = new Set();
  let current = start;
  while (chosen.length < window.maxStops && pool.length) {
    pool.sort((a, b) => {
      const aCategory = Number(a.categoryId ?? a.category_id);
      const bCategory = Number(b.categoryId ?? b.category_id);
      const aPenalty = (preferred.size && !preferred.has(aCategory) ? 15 : 0) + (usedCategories.has(aCategory) ? 4 : 0);
      const bPenalty = (preferred.size && !preferred.has(bCategory) ? 15 : 0) + (usedCategories.has(bCategory) ? 4 : 0);
      return distanceKm(current, a) + aPenalty - distanceKm(current, b) - bPenalty;
    });
    const next = pool.shift();
    next.leg_distance_km = Number(distanceKm(current, next).toFixed(2));
    chosen.push(next);
    usedCategories.add(Number(next.categoryId ?? next.category_id));
    current = next;
  }

  return { timeWindow: options.timeWindow || 'full_day', startTime: window.start, endTime: window.end, stops: [start, ...chosen] };
}

module.exports = { distanceKm, buildDynamicTrip, TIME_WINDOWS, isAvailable };
