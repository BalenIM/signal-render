# signal-render
Cloud renders for Signal videos. Push a folder to `jobs/<name>/` (engine page + `mix.wav`); GitHub Actions renders it with
[lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar) and attaches `<name>.mp4` to a release named `<name>`.
No keys or secrets live here.
