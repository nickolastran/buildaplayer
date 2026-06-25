/**
 * MLB headshot image URL for a player id (MLBAM id, which is what we store as
 * `RealPlayer.id`). The `d_people:generic:headshot` default makes the service
 * return a neutral silhouette for any id without a photo, so callers never need
 * a separate fallback image.
 */
export function headshotUrl(playerId: string, width = 120): string {
  return (
    "https://img.mlbstatic.com/mlb-photos/image/upload/" +
    "d_people:generic:headshot:67:current.png/" +
    `w_${width},q_auto:best/v1/people/${playerId}/headshot/67/current`
  );
}
