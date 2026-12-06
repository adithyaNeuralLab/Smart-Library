const crypto = require("crypto");

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

const toBase32 = (buffer) => {
    let bits = 0;
    let value = 0;
    let output = "";
    for (const byte of buffer) {
        value = (value << 8) | byte;
        bits += 8;
        while (bits >= 5) {
            output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
            bits -= 5;
        }
    }
    if (bits > 0) {
        output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
    }
    return output;
};

const fromBase32 = (str) => {
    const cleaned = String(str || "").toUpperCase().replace(/=+$/, "").replace(/[^A-Z2-7]/g, "");
    let bits = 0;
    let value = 0;
    const bytes = [];
    for (const char of cleaned) {
        const idx = BASE32_ALPHABET.indexOf(char);
        if (idx === -1) continue;
        value = (value << 5) | idx;
        bits += 5;
        if (bits >= 8) {
            bytes.push((value >>> (bits - 8)) & 255);
            bits -= 8;
        }
    }
    return Buffer.from(bytes);
};

const generateTotpSecret = () => toBase32(crypto.randomBytes(20));

const generateTotpCode = (secret, stepOffset = 0, stepSeconds = 30) => {
    const key = fromBase32(secret);
    const counter = Math.floor(Date.now() / 1000 / stepSeconds) + stepOffset;
    const counterBuf = Buffer.alloc(8);
    counterBuf.writeBigUInt64BE(BigInt(counter));
    const hmac = crypto.createHmac("sha1", key).update(counterBuf).digest();
    const offset = hmac[hmac.length - 1] & 0x0f;
    const code =
        ((hmac[offset] & 0x7f) << 24) |
        ((hmac[offset + 1] & 0xff) << 16) |
        ((hmac[offset + 2] & 0xff) << 8) |
        (hmac[offset + 3] & 0xff);
    return String(code % 1000000).padStart(6, "0");
};

const verifyTotpCode = (secret, token) => {
    const clean = String(token || "").trim();
    if (!/^\d{6}$/.test(clean)) return false;
    for (const offset of [-1, 0, 1]) {
        if (generateTotpCode(secret, offset) === clean) {
            return true;
        }
    }
    return false;
};

const buildOtpAuthUri = (email, secret, issuer = "SmartLibrary") => {
    return `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(email)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&digits=6&period=30`;
};

module.exports = {
    generateTotpSecret,
    generateTotpCode,
    verifyTotpCode,
    buildOtpAuthUri
};
