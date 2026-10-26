
"use client";

export default function ConnectSpotify() {
  return (
    <button
      onClick={() => {
        window.location.href = "/api/spotify/connect";
      }}
    >
      Connect Spotify
    </button>
  );
}
