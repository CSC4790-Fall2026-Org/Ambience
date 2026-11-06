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
      extraParams: {
        show_dialog: 'true',
      },
    },
    discovery
  );

  useEffect(() => {
    console.log('SPOTIFY RESPONSE CHANGED:', response);
  
    if (!response) {
      console.log('No Spotify response received yet.');
      return;
    }
  
    if (response.type === 'error') {
      console.log('SPOTIFY AUTH ERROR:', response);
      setStatus(`Error: ${response.error?.message ?? 'Authorization failed'}`);
      return;
    }
  
    if (response.type !== 'success') {
      console.log('SPOTIFY AUTH NOT SUCCESSFUL:', response.type);
      return;
    }
  
    console.log('SPOTIFY AUTH SUCCESS:', response.params);
  
    if (!request?.codeVerifier) {
      console.log('MISSING CODE VERIFIER');
      setStatus('Error: Missing code verifier');
      return;
    }
  
    console.log('EXCHANGING SPOTIFY CODE...');
  
    exchangeCodeAsync(
      {
        clientId: CLIENT_ID,
        code: response.params.code,
        redirectUri,
        extraParams: {
          code_verifier: request.codeVerifier,
        },
      },
      discovery
    )
      .then(async (tokens) => {
        console.log('SPOTIFY TOKEN EXCHANGE SUCCESS:', {
          hasAccessToken: !!tokens.accessToken,
          hasRefreshToken: !!tokens.refreshToken,
          expiresIn: tokens.expiresIn,
        });
  
        await SecureStore.setItemAsync('spotify_access', tokens.accessToken);
  
        if (tokens.refreshToken) {
          await SecureStore.setItemAsync('spotify_refresh', tokens.refreshToken);
        }
  
        await SecureStore.setItemAsync(
          'spotify_expires_at',
          String(Date.now() + (tokens.expiresIn ?? 3600) * 1000)
        );
  
        setStatus('Connected!');
      })
      .catch((error) => {
        console.error('SPOTIFY TOKEN EXCHANGE FAILED:', error);
        setStatus(`Token error: ${error.message}`);
      });
  }, [response, request]);

  console.log('Exchanging Spotify authorization code...');

  return (
    <View style={{ gap: 8 }}> 
      <Pressable
        onPress={async () => {
          console.log('CONNECT SPOTIFY BUTTON PRESSED');
          setStatus('Opening Spotify...');
          const result = await promptAsync();
          console.log('SPOTIFY PROMPT RESULT:', result);
        }}
        disabled={!request}
      > 
        <Text>Connect Spotify</Text>
        <Text selectable>{redirectUri}</Text>
      </Pressable>

      <Text>{status}</Text>

      {/* Debug for uri address. */}
      <Text selectable style={{ fontSize: 11 }}>
        Sent URI: {request?.redirectUri}
      </Text>
      <Text style={{ fontSize: 11 }}>
        Client ID: {CLIENT_ID ? `${CLIENT_ID.slice(0, 4)}…${CLIENT_ID.slice(-4)}` : 'MISSING'}
      </Text>
    </View>
  );
}

console.log('CONNECT SPOTIFY COMPONENT MOUNTED');
