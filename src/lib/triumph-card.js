export function isTriumphCardDesign(design) {
  return design?.code === "2027-GAME-23" || /\b(?:triumph|trump)\s+card\b/i.test(design?.name || "");
}

// Existing Triumph Card records predate the admin setting. An explicit false
// always wins, so the checkbox can turn the feature off without a migration.
export function hasCentreLetter(design) {
  return design?.centreLetterEnabled ?? isTriumphCardDesign(design);
}

export function centreLetterPreview(design) {
  return design?.centreLetterPreview?.url || (isTriumphCardDesign(design) ? "/images/covers/triumph-card-blank.png" : "");
}
