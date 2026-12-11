import assert from "node:assert/strict";
import crypto from "node:crypto";
import {
  buildPkceAuthorizeUrl,
  createPkcePair,
  FRAPPE_OAUTH_CLIENT_ID,
  FRAPPE_OAUTH_REDIRECT_URI,
  FRAPPE_OAUTH_SCOPE,
  FRAPPE_SITE_URL,
  frappeAuthHeaders,
  frappeExchangePkceCode,
  FrappeError,
  parseOAuthCallbackInput,
} from "../src/lib/frappe";

const originalFetch = globalThis.fetch;

async function main() {
  try {
    // 1. createPkcePair generates valid S256 code_challenge
    const pkce = createPkcePair();
    assert.ok(pkce.state.length >= 20);
    assert.ok(pkce.codeVerifier.length >= 32);
    const expectedChallenge = crypto
      .createHash("sha256")
      .update(pkce.codeVerifier)
      .digest("base64url");
    assert.equal(pkce.codeChallenge, expectedChallenge);

    // 2. buildPkceAuthorizeUrl produces expected OAuth PKCE URL
    const authUrl = new URL(
      buildPkceAuthorizeUrl(pkce.state, pkce.codeChallenge)
    );
    assert.equal(
      `${authUrl.origin}${authUrl.pathname}`,
      `${FRAPPE_SITE_URL}/api/method/frappe.integrations.oauth2.authorize`
    );
    assert.equal(authUrl.searchParams.get("response_type"), "code");
    assert.equal(authUrl.searchParams.get("client_id"), FRAPPE_OAUTH_CLIENT_ID);
    assert.equal(
      authUrl.searchParams.get("redirect_uri"),
      FRAPPE_OAUTH_REDIRECT_URI
    );
    assert.equal(authUrl.searchParams.get("scope"), FRAPPE_OAUTH_SCOPE);
    assert.equal(authUrl.searchParams.get("state"), pkce.state);
    assert.equal(authUrl.searchParams.get("code_challenge"), pkce.codeChallenge);
    assert.equal(authUrl.searchParams.get("code_challenge_method"), "S256");
    assert.equal(FRAPPE_OAUTH_CLIENT_ID, "7n9k0fmlsp");
    assert.equal(
      FRAPPE_OAUTH_REDIRECT_URI,
      `${FRAPPE_SITE_URL}/erp-link-complete`
    );

    // 3. parseOAuthCallbackInput handles URLs, query strings, and invalid inputs
    assert.deepEqual(
      parseOAuthCallbackInput(
        "  https://erp.livro.systems/erp-link-complete?code=abc123&state=xyz789  "
      ),
      { code: "abc123", state: "xyz789" }
    );
    assert.deepEqual(
      parseOAuthCallbackInput("?code=only_code"),
      { code: "only_code", state: null }
    );
    assert.deepEqual(
      parseOAuthCallbackInput("code=q_code&state=q_state"),
      { code: "q_code", state: "q_state" }
    );
    assert.equal(
      parseOAuthCallbackInput("https://erp.livro.systems/erp-link-complete?state=xyz"),
      null
    );
    assert.equal(parseOAuthCallbackInput("not a callback"), null);
    assert.equal(parseOAuthCallbackInput(""), null);

    // 4. frappeAuthHeaders returns Bearer header
    assert.deepEqual(frappeAuthHeaders("tok_abc"), {
      Authorization: "Bearer tok_abc",
    });

    // 5. frappeExchangePkceCode success and error handling
    let capturedUrl = "";
    let capturedBody = "";
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      capturedUrl = String(input);
      capturedBody = String(init?.body ?? "");
      return new Response(
        JSON.stringify({ access_token: "pkce_tok_999", expires_in: 3600 }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as typeof fetch;

    const tokenRes = await frappeExchangePkceCode("code_555", pkce.codeVerifier);
    assert.equal(
      capturedUrl,
      `${FRAPPE_SITE_URL}/api/method/frappe.integrations.oauth2.get_token`
    );
    const params = new URLSearchParams(capturedBody);
    assert.equal(params.get("grant_type"), "authorization_code");
    assert.equal(params.get("code"), "code_555");
    assert.equal(params.get("redirect_uri"), FRAPPE_OAUTH_REDIRECT_URI);
    assert.equal(params.get("client_id"), FRAPPE_OAUTH_CLIENT_ID);
    assert.equal(params.get("code_verifier"), pkce.codeVerifier);
    assert.deepEqual(tokenRes, {
      access_token: "pkce_tok_999",
      expires_in: 3600,
    });

    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({ error_description: "Invalid code verifier" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      )) as typeof fetch;

    await assert.rejects(
      () => frappeExchangePkceCode("bad_code", "bad_verifier"),
      (err: unknown) =>
        err instanceof FrappeError &&
        err.status === 400 &&
        err.message === "Invalid code verifier"
    );

    console.log("All PKCE OAuth verification checks passed.");
  } finally {
    globalThis.fetch = originalFetch;
  }
}

main();
