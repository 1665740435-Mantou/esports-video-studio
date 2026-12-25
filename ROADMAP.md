# Version and roadmap

This work is unreleased. Use the commit ID when reporting a result. For a future release, use semantic versioning. Reserve major changes for incompatible behavior, minor changes for compatible features and patches for compatible fixes. Record migrations and verification steps before tagging.

## Current behavior

The local protocol uses project revisions and exclusive frame endpoints. Keep older project files readable. An incompatible change to stored project JSON or the sample recipe needs migration instructions and a recovery test.

## Next work

1. Add a tool diagnostics command that reports encoder, probe and browser availability without printing local paths or session URLs.
2. Compare frame counts and first and last captions on a square and vertical test card. Check cancellation leaves no partial published clip.
3. Resolve rights for the existing interface art and screenshots before assembling a distributable desktop build.
