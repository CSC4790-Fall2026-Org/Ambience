import { exchangeCodeAsync, makeRedirectUri, useAuthRequest } from 'expo-auth-session';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

WebBrowser.maybeCompleteAuthSession();

const CLIENT_ID = process.env.EXPO_PUBLIC_SPOTIFY_CLIENT_ID ?? '';

const discovery = {
  authorizationEndpoint: 'https://accounts.spotify.com/authorize',
  tokenEndpoint: 'https://accounts.spotify.com/api/token',
};

const redirectUri = makeRedirectUri({ scheme: 'musicapp', path: 'spotify-auth' });

export default function ConnectSpotify() {
  const [status, setStatus] = useState('Not connected');

  const [request, response, promptAsync] = useAuthRequest(
    {
      clientId: CLIENT_ID,
      scopes: [
        'user-read-private',
        'user-read-email',
        'playlist-modify-public',
        'playlist-modify-private',
      ],
      usePKCE: true,
      redirectUri,
    },
    discovery
  );

  useEffect(() => {
    if (!response) return;

    if (response.type === 'error') {
      setStatus(`Error: ${response.error?.message ?? JSON.stringify(response.params)}`);
      return;
    }
    if (response.type !== 'success' || !request?.codeVerifier) return;

    exchangeCodeAsync(
      {
        clientId: CLIENT_ID,
        code: response.params.code,
        redirectUri,
        extraParams: { code_verifier: request.codeVerifier },
      },
      discovery
    )
      .then(async (tokens) => {
        await SecureStore.setItemAsync('spotify_access', tokens.accessToken);
        if (tokens.refreshToken) {
          await SecureStore.setItemAsync('spotify_refresh', tokens.refreshToken);
        }
        setStatus('Connected!');
      })
      .catch((e) => setStatus(`Token error: ${e.message}`));
  }, [response]);

  return (
    <View style={{ gap: 8 }}> 
      <Pressable onPress={() => promptAsync()} disabled={!request}>
        <Text>Connect Spotify</Text>
        <Text selectable>{redirectUri}</Text>
      </Pressable>

      <Text>{status}</Text>

      {/* Debug info. Delete once it works. */}
      <Text selectable style={{ fontSize: 11 }}>
        Sent URI: {request?.redirectUri}
      </Text>
      <Text style={{ fontSize: 11 }}>
        Client ID: {CLIENT_ID ? `${CLIENT_ID.slice(0, 4)}…${CLIENT_ID.slice(-4)}` : 'MISSING'}
      </Text>
    </View>
  );
}
