// Round to the nearest rupee and group digits the Indian/Nepali way.
export const fmt = (n: number) => Math.round(n).toLocaleString('en-IN');
