export function normalizeDegrees(degrees: number) {
  return ((degrees % 360) + 360) % 360;
}

export function getMoonPhaseInfo(sunRotation: number, moonRotation: number) {
  const relativeAngle = normalizeDegrees(moonRotation - sunRotation);
  const illumination = (1 - Math.cos((relativeAngle * Math.PI) / 180)) / 2;

  return {
    illumination,
    isWaxing: relativeAngle <= 180,
    phaseName: getMoonPhaseName(relativeAngle),
    relativeAngle
  };
}

export function getMoonPhaseName(relativeAngle: number) {
  const angle = normalizeDegrees(relativeAngle);

  if (angle < 22.5 || angle >= 337.5) {
    return "New Moon";
  }

  if (angle < 67.5) {
    return "Waxing Crescent";
  }

  if (angle < 112.5) {
    return "First Quarter";
  }

  if (angle < 157.5) {
    return "Waxing Gibbous";
  }

  if (angle < 202.5) {
    return "Full Moon";
  }

  if (angle < 247.5) {
    return "Waning Gibbous";
  }

  if (angle < 292.5) {
    return "Last Quarter";
  }

  return "Waning Crescent";
}

export function getIlluminatedMoonPath(radius: number, relativeAngle: number) {
  const angle = normalizeDegrees(relativeAngle);
  const epsilon = 0.0001;

  if (angle < epsilon || angle > 360 - epsilon) {
    return "";
  }

  if (Math.abs(angle - 180) < epsilon) {
    return [
      `M 0 ${-radius}`,
      `A ${radius} ${radius} 0 1 1 0 ${radius}`,
      `A ${radius} ${radius} 0 1 1 0 ${-radius}`,
      "Z"
    ].join(" ");
  }

  const waxing = angle <= 180;
  const gibbous = angle > 90 && angle < 270;
  const terminatorRadius = Math.max(radius * Math.abs(Math.cos((angle * Math.PI) / 180)), 0.0001);

  if (Math.abs(angle - 90) < epsilon || Math.abs(angle - 270) < epsilon) {
    return waxing
      ? `M 0 ${-radius} A ${radius} ${radius} 0 0 1 0 ${radius} L 0 ${-radius} Z`
      : `M 0 ${-radius} A ${radius} ${radius} 0 0 0 0 ${radius} L 0 ${-radius} Z`;
  }

  if (waxing) {
    return [
      `M 0 ${-radius}`,
      `A ${radius} ${radius} 0 0 1 0 ${radius}`,
      `A ${terminatorRadius} ${radius} 0 0 ${gibbous ? 1 : 0} 0 ${-radius}`,
      "Z"
    ].join(" ");
  }

  return [
    `M 0 ${-radius}`,
    `A ${radius} ${radius} 0 0 0 0 ${radius}`,
    `A ${terminatorRadius} ${radius} 0 0 ${gibbous ? 0 : 1} 0 ${-radius}`,
    "Z"
  ].join(" ");
}
