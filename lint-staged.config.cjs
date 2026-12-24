/** @type {import('lint-staged').Config} */
module.exports = {
  "**/*.(ts|tsx)": () => "npx tsc --noEmit",
  "**/*.(ts|tsx|js|cjs)": (filenames) => [
    `npx oxlint --fix --no-error-on-unmatched-pattern ${filenames.join(" ")}`,
    `npx prettier --write ${filenames.join(" ")}`,
  ],
  "**/*.(md|json)": (filenames) =>
    `npx prettier --write ${filenames.join(" ")}`,
};
