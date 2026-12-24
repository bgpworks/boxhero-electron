/** @type {import('lint-staged').Config} */
module.exports = {
  "**/*.(ts|tsx)": () => "tsc --noEmit",
  "**/*.(ts|tsx|js|cjs)": [
    "oxlint --fix --no-error-on-unmatched-pattern",
    "oxfmt --no-error-on-unmatched-pattern",
  ],
  "**/*.(md|json)": "oxfmt --no-error-on-unmatched-pattern",
};
