# Match Check (Jellyfin 12.x)

## Build (needs Docker)
Run in this folder (Linux, macOS or PowerShell):

    docker run --rm -v "${PWD}:/src" -w /src mcr.microsoft.com/dotnet/sdk:10.0 dotnet publish -c Release -o out

Or, with the .NET 10 SDK installed: `dotnet publish -c Release -o out`

## Install
1. Create a folder `MatchCheck_1.0.0.0` inside Jellyfin's `plugins` folder (often `/config/plugins` in Docker).
2. Copy `out/Jellyfin.Plugin.MatchCheck.dll` into it.
3. Restart Jellyfin. Open the Dashboard and choose **Match Check** in the side menu.

The plugin only reads your library. It changes nothing.

## Limits
- Flags are guesses. Translated titles and absolute-numbered anime can be flagged wrongly.
- Extra versions of the same movie or episode are not listed separately.

## Install from the Jellyfin UI
1. Put these files in a **public** GitHub repository.
2. Actions > Release plugin > Run workflow.
3. In Jellyfin, add this as a plugin repository (replace USER and REPO, and `main` if your branch differs):
   `https://raw.githubusercontent.com/USER/REPO/main/manifest.json`
4. Install Match Check from the plugin catalog and restart Jellyfin.
