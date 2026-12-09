import crypto from "crypto";

export function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(pin, salt, 32).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPin(pin: string, storedHash: string): boolean {
  if (!pin || !storedHash || !storedHash.includes(":")) return false;
  const [salt, originalHex] = storedHash.split(":");
  if (!salt || !originalHex) return false;
  try {
    const derivedBuf = crypto.scryptSync(pin, salt, 32);
    const originalBuf = Buffer.from(originalHex, "hex");
    if (derivedBuf.length !== originalBuf.length) return false;
    return crypto.timingSafeEqual(derivedBuf, originalBuf);
  } catch {
    return false;
  }
}

export function generatePin(): string {
  return String(crypto.randomInt(1000, 10000));
}

export function generateInviteCode(
  displayName: string,
  existingCodes: Set<string>
): string {
  const clean = displayName
    .replace(/[^a-zA-Z]/g, "")
    .toUpperCase()
    .slice(0, 3)
    .padEnd(3, "X");

  for (let i = 0; i < 30; i += 1) {
    const num = crypto.randomInt(100, 1000);
    const candidate = `${clean}-${num}`;
    if (!existingCodes.has(candidate)) {
      return candidate;
    }
  }
  return `${clean}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
}

export function generateGateCode(): string {
  const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `NKPARK-${suffix}`;
}
