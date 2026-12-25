import { createECDH, createPublicKey, verify } from "node:crypto";
import { describe, expect, it } from "vitest";
import { getVapidHeaders } from "web-push";
import { isPushEndpoint, vapidKeys } from "./push";

describe("web push", () => {
  it("derives one working key pair per secret", () => {
    const a = vapidKeys("secret-a")!;
    expect(vapidKeys("secret-a")).toEqual(a);
    expect(vapidKeys("secret-b")!.publicKey).not.toBe(a.publicKey);
    expect(vapidKeys("")).toBeNull();

    // A message signed with it checks out against the public key, as a push service would do.
    const { Authorization } = getVapidHeaders("https://fcm.googleapis.com", "https://daygem.vercel.app", a.publicKey, a.privateKey, "aes128gcm") as { Authorization: string };
    const [head, body, sig] = /t=([^,]+)/.exec(Authorization)![1]!.trim().split(".");
    const raw = Buffer.from(a.publicKey, "base64url");
    const key = createPublicKey({ format: "jwk", key: { kty: "EC", crv: "P-256", x: raw.subarray(1, 33).toString("base64url"), y: raw.subarray(33).toString("base64url") } });
    expect(verify("sha256", Buffer.from(`${head}.${body}`), { key, dsaEncoding: "ieee-p1363" }, Buffer.from(sig!, "base64url"))).toBe(true);
    const ecdh = createECDH("prime256v1");
    ecdh.setPrivateKey(Buffer.from(a.privateKey, "base64url"));
    expect(ecdh.getPublicKey().toString("base64url")).toBe(a.publicKey);
  });

  it("only posts to real push services", () => {
    for (const ok of ["https://fcm.googleapis.com/fcm/send/abc", "https://updates.push.services.mozilla.com/wpush/v2/x", "https://web.push.apple.com/Qx", "https://db5p.notify.windows.com/w/?token=x"]) expect(isPushEndpoint(ok)).toBe(true);
    for (const no of ["http://fcm.googleapis.com/x", "https://localhost/x", "https://fcm.googleapis.com.evil.com/x", "https://evilpush.apple.com/x", "https://fcm.googleapis.com:8443/x", "https://169.254.169.254/", "nope", null]) expect(isPushEndpoint(no)).toBe(false);
  });
});
