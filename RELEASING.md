# Releases

Use Node 24 and a clean checkout. Use [Semantic Versioning](https://semver.org/). Choose `patch` for compatible fixes, `minor` for additive APIs and `major` for breaking changes.

1. Commit the implementation and rebuilt `dist/` files on a branch. Use short, descriptive commit subjects.
2. Run `npm run release:prepare -- minor` with the appropriate bump. This updates the manifest and lockfile and adds a dated changelog entry from commits since the last version tag. Review the wording and commit those three files.
3. Merge through a pull request after CI passes. Check the demo and packed consumers. The required CI job must pass on the merge commit too.
4. Run **Publish to npm** on `master` using the exact new version, for example `gh workflow run release.yml --ref master -f version=2.2.0`. The workflow checks the version, rebuilds the distribution and tests the archive with React 16.8, 18 and 19 before publishing. It creates the matching GitHub release and tag from the changelog.
5. Verify `npm view react-kakao-postcode@latest version dist.integrity dist.attestations` and try a fresh install. Registry updates can take a few minutes. If npm succeeded but GitHub tagging failed, verify the version and finish the GitHub release at that workflow SHA. Never republish a version or move a published tag.

This workflow requires an [npm trusted publisher](https://docs.npmjs.com/trusted-publishers/) for `PotLid/react-kakao-postcode`, workflow `release.yml` and environment `npm`, limited to deployments from `master`. The workflow requests a short-lived identity for publication. No npm token belongs in the repository.
