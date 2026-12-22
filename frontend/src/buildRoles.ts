// A named designer can be useful for discovery without proving a construction award.
export const deliveryRole = /contractor|construction (manager|lead)|design-builder/i;
export const buildingRole = new RegExp(
  deliveryRole.source + "|engineering|construction partner|builder|architect|design firm|fabricator|commissioning|planning consultant",
  "i",
);
