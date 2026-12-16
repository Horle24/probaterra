import crypto from "crypto";

/**
 * Generates a deterministic-looking verification stamp for a finalized
 * (paid) document packet. This is NOT a legal cryptographic signature -
 * it's a SHA-256 digest of the packet metadata plus a timestamp, formatted
 * to look like a notarization stamp. It gives the footer something
 * concrete and unique per packet, which is the MVP's goal: signal
 * "this copy is the verified, paid copy" vs. the watermarked preview.
 *
 * For a real product, replace this with an actual signing flow (e.g. a
 * detached PKCS#7/CAdES signature, a timestamping authority (RFC 3161),
 * or at minimum an HMAC signed with a server-only secret) plus a
 * verification endpoint the recipient (immigration office, court clerk)
 * can use to check authenticity.
 */
export function generateVerificationStamp(packetId: string): {
  hash: string;
  timestamp: string;
  display: string;
} {
  const timestamp = new Date().toISOString();
  const hash = crypto
    .createHash("sha256")
    .update(`${packetId}:${timestamp}:${process.env.STAMP_SALT ?? "probaterra-mvp"}`)
    .digest("hex")
    .slice(0, 24)
    .toUpperCase();

  const display = `VERIFIED COPY . ${hash} . ${new Date(timestamp).toUTCString()}`;

  return { hash, timestamp, display };
}
