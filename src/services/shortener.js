import crypto from 'crypto';
import db from '../db.js';

// Base62 Alphabet (0-9, a-z, A-Z)
const BASE62 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const SHORT_CODE_LENGTH = 7;

/**
 * 1. Hashing & Encoding Logic
 * Converts a string into an MD5 hash, then encodes it into Base62.
 */
export function hashBase62(input) {
  // Step 1: Create an MD5 hash of the input string
  const md5Hash = crypto.createHash('md5').update(input).digest('hex');
  
  // Step 2: Convert the hexadecimal hash into a BigInt to perform math operations
  let hashInt = BigInt(`0x${md5Hash}`);
  
  // Step 3: Base62 Encoding (Division approach)
  let base62String = '';
  const base = BigInt(62);
  
  while (hashInt > 0) {
    const remainder = Number(hashInt % base);
    base62String = BASE62[remainder] + base62String;
    hashInt = hashInt / base;
  }
  
  // Step 4: Truncation
  return base62String.substring(0, SHORT_CODE_LENGTH);
}

/**
 * 2. Short Code Generation with Collision Handling (System Design Focus)
 * This function handles the logic of checking the KV store for collisions.
 */
export async function generateShortCode(longUrl, attempt = 0) {
  // If we have collided, we append the attempt number as a "salt" to change the hash output
  const salt = attempt === 0 ? '' : `_${attempt}`;
  const inputString = `${longUrl}${salt}`;
  
  // Generate our 7-character string
  const shortCode = hashBase62(inputString);
  
  // Checking the Redis KV Store for collisions
  const existingLongUrl = await db.get(shortCode);
  
  if (!existingLongUrl) {
    // 🎉 Success! The key is empty. We can use this shortCode.
    return shortCode;
  }
  
  // COLLISION DETECTED
  if (existingLongUrl === longUrl) {
    // Automatic Deduplication: 
    // Wait, the collision is the EXACT same URL! Someone already shortened this.
    // Instead of making a new DB entry, just return the existing short code.
    return shortCode;
  }
  
  // True Collision: Same shortCode, DIFFERENT longUrl.
  // We must recursively try again with a salt (increment attempt)
  console.warn(`[System Design] Collision detected for code ${shortCode}. Retrying... (Attempt ${attempt + 1})`);
  return generateShortCode(longUrl, attempt + 1);
}
