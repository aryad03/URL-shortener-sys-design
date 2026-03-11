import { expect, test, describe } from "bun:test";
import { hashBase62, generateShortCode } from "./services/shortener.js";
import db from "./db.js";

describe("URL Shortener Logic Tests", () => {
    
    test("hashBase62 generates exactly 7 character strings", () => {
        const short1 = hashBase62("https://google.com");
        const short2 = hashBase62("https://a.com");
        
        expect(short1.length).toBe(7);
        expect(short2.length).toBe(7);
    });

    test("hashBase62 is deterministic (Deduplication system design feature)", () => {
        const url = "https://github.com/oven-sh/bun";
        const run1 = hashBase62(url);
        const run2 = hashBase62(url);
        
        // Same URL should yield the exact same Base62 hash
        expect(run1).toBe(run2);
    });

    test("Collision Resolution Strategy Appends Salt and Generates New Code", async () => {
        const baseObjectUrl = "https://example.com/collision-test";
        
        // 1. Expected default short code
        const defaultCode = hashBase62(baseObjectUrl); // Attempt 0
        
        // 2. Expected short code if attempt = 1
        const saltedUrl = `${baseObjectUrl}_1`;
        const expectedSaltedCode = hashBase62(saltedUrl);

        // We can simulate the generation logic:
        const try1 = await generateShortCode(baseObjectUrl, 0); // Should be defaultCode
        const try2 = await generateShortCode(baseObjectUrl, 1); // Forcing attempt 1
        
        expect(try1).toBe(defaultCode);
        expect(try2).toBe(expectedSaltedCode);
        expect(try1).not.toBe(try2);
    });

});
