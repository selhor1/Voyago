import crypto from "crypto";

export function createReference() {
  return `VYG-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}
