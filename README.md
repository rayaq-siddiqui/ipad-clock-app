# Family iPad Clock

A planned full-screen digital/analog clock with slowly rotating family photos,
designed to give an older iPad mini a useful place at home.

This repository currently contains requirements and project guidance. The target
is an A1432 original Wi-Fi iPad mini, supporting up to iOS 9.3.5. The installed OS
is still being confirmed. The owner chose a lightweight Home Screen web app and
is reviewing the final feature scope. There is no runnable app yet.

- [Specification and progress](specs/plan.md)
- [Contributor guidance and jj workflow](AGENTS.md)

The app will follow the iPad's own clock and time zone, with no internet time API.
It will use static HTML, CSS, and JavaScript without a framework. Photo features
and clock styles are under review; low resource use is the priority. Wi-Fi will
be assumed available when reopening the app.
