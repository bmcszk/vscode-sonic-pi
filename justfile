# npm scripts are the source of truth; these recipes are thin wrappers.
default:
    @just --list

lint:
    npm run lint
    npm run format:check

test-unit:
    npm run test:unit

test:
    npm test

# The only sanctioned way to produce a vsix artifact. Packages exactly like the publish
# workflow (with dependencies), then runs the artifact-level smoke gate on the REAL
# package: `--no-dependencies` or a stripped module graph fails here, not in a user's
# extension host (bean sonic-pi-vsix-dep: the 0.2.2-dev install died on 'Cannot find
# module osc-js' because the artifact was built around the gate).
package:
    npm run build
    npx --yes @vscode/vsce@4.1.0 package --out /tmp/sonic-pi-dev.vsix
    node test/vsix-smoke.test.js

# Install-for-testing goes through the gate: no hand-packaged vsix can reach
# `code --install-extension` without passing the smoke check first.
install:
    just package
    code --install-extension /tmp/sonic-pi-dev.vsix --force
