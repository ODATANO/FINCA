/**
 * Test-only auth strategy. Maps every request to a fixed wallet identity
 * (`addr_test1xxx`) so existing tests run authenticated without minting JWTs.
 * Wired in via `cds.env.requires.auth.kind = './test/auth-stub'` in env.js.
 *
 * Send `x-test-anonymous: 1` to get CAP's real anonymous user instead — needed
 * to cover the pre-login path (nonce/verify), which every other test bypasses.
 */
const cds = require('@sap/cds');

const { WALLET_ROLES } = require('../srv/auth/jwt-middleware');

const TEST_WALLET = process.env.TEST_WALLET || 'addr_test1xxx';

module.exports = (req, _res, next) => {
  if (req.headers['x-test-anonymous']) {
    req.user = new cds.User.Anonymous();
    return next();
  }
  req.user = new cds.User({
    id: TEST_WALLET,
    roles: WALLET_ROLES
  });
  next();
};
