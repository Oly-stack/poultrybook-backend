const crypto = require("crypto");

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; 

function generateCode(length = 8) {
  let code = "";
  for (let i = 0; i < length; i++) {
    code += ALPHABET[crypto.randomInt(0, ALPHABET.length)];
  }
  return code;
}

function generatePermanentId() {
  return `ATT-${generateCode(6)}`;
}

module.exports = { generateCode, generatePermanentId };