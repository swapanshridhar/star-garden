# Contributing

Thank you for helping. Bug reports, ideas and pull requests are all welcome.

- **Bugs:** say which device and browser, which storage (home server, Google Sheet or this device
  only), and what you expected to happen.
- **Pull requests:** read `CLAUDE.md` first. It explains how the app is built and the rules that keep every
  family's saved data working. Keep changes small and focused, and check them on a tablet size and a phone size.
- **Please don't** add trackers, analytics, adverts, outside scripts or new dependencies.
- **Tests:** run `sh tests/run.sh` before sending a change (Python 3.9+, Node 22+ and Chrome or Chromium). It
  runs the home server's tests, the Google Sheet script's, and the app end to end in headless Chrome, and
  GitHub runs it again on every push. A change to what the app does comes with a test for it, and a change to
  an existing behaviour updates its test in the same pull request.

## Licence of contributions

Star Garden is licensed under the GNU Affero General Public License v3.0 (see `LICENSE`).

By sending a contribution (a pull request, patch or any other change), you confirm that you wrote it or have
the right to submit it, and you agree that:

1. your contribution is licensed under the AGPL-3.0, like the rest of the project; and
2. you also grant Swapan Shridhar a perpetual, worldwide, non-exclusive, royalty-free, irrevocable licence
   to use, copy, change, distribute and sublicense your contribution, including under licences other than
   the AGPL-3.0.

The second point lets the project be offered under other terms as well, for example a commercial licence,
without having to find every contributor again. You keep the copyright in your own work.
