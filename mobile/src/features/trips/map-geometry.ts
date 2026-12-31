type Coordinate = [longitude: number, latitude: number];

const arcSampleCount = 33;
const maximumArcOffset = 14;

function toUnitVector(longitude: number, latitude: number) {
  const longitudeRadians = (longitude * Math.PI) / 180;
  const latitudeRadians = (latitude * Math.PI) / 180;
  const latitudeScale = Math.cos(latitudeRadians);

  return [
    latitudeScale * Math.cos(longitudeRadians),
    latitudeScale * Math.sin(longitudeRadians),
    Math.sin(latitudeRadians),
  ];
}

export function createFlightArc(
  coordinates: number[][]
): number[][][] {
  if (coordinates.length < 2) {
    return [coordinates];
  }

  const startValues = coordinates[0];
  const endValues = coordinates[coordinates.length - 1];

  if (!startValues || !endValues) {
    return [coordinates];
  }

  const startLongitude = startValues[0];
  const startLatitude = startValues[1];
  const endLongitude = endValues[0];
  const endLatitude = endValues[1];

  if (
    !Number.isFinite(startLongitude) ||
    !Number.isFinite(startLatitude) ||
    !Number.isFinite(endLongitude) ||
    !Number.isFinite(endLatitude)
  ) {
    return [coordinates];
  }

  const startVector = toUnitVector(startLongitude, startLatitude);
  const endVector = toUnitVector(endLongitude, endLatitude);
  const dotProduct = Math.max(
    -1,
    Math.min(
      1,
      startVector[0] * endVector[0] +
        startVector[1] * endVector[1] +
        startVector[2] * endVector[2]
    )
  );
  const angle = Math.acos(dotProduct);
  const sinAngle = Math.sin(angle);

  if (angle < 1e-6 || Math.abs(sinAngle) < 1e-6) {
    return [coordinates];
  }

  const distanceDegrees = (angle * 180) / Math.PI;
  const direction = Math.sign(startLatitude + endLatitude) || 1;
  const arcOffset = Math.min(
    maximumArcOffset,
    distanceDegrees * 0.12
  );
  const arcPoints: Coordinate[] = [];

  for (let index = 0; index < arcSampleCount; index += 1) {
    const progress = index / (arcSampleCount - 1);
    const startWeight =
      Math.sin((1 - progress) * angle) / sinAngle;
    const endWeight =
      Math.sin(progress * angle) / sinAngle;
    const x =
      startWeight * startVector[0] +
      endWeight * endVector[0];
    const y =
      startWeight * startVector[1] +
      endWeight * endVector[1];
    const z =
      startWeight * startVector[2] +
      endWeight * endVector[2];
    const longitude = (Math.atan2(y, x) * 180) / Math.PI;
    const latitude =
      (Math.atan2(z, Math.hypot(x, y)) * 180) / Math.PI +
      direction * arcOffset * Math.sin(Math.PI * progress);

    arcPoints.push([
      longitude,
      Math.max(-85, Math.min(85, latitude)),
    ]);
  }

  const paths: Coordinate[][] = [[]];

  for (const point of arcPoints) {
    const path = paths[paths.length - 1];
    const previous = path[path.length - 1];

    if (previous && Math.abs(point[0] - previous[0]) > 180) {
      const movingEast = point[0] < previous[0];
      const unwrappedLongitude =
        point[0] + (movingEast ? 360 : -360);
      const boundary = movingEast ? 180 : -180;
      const progress =
        (boundary - previous[0]) /
        (unwrappedLongitude - previous[0]);
      const crossingLatitude =
        previous[1] + (point[1] - previous[1]) * progress;

      path.push([boundary, crossingLatitude]);
      paths.push([[-boundary, crossingLatitude]]);
    }

    paths[paths.length - 1].push(point);
  }

  return paths;
}
