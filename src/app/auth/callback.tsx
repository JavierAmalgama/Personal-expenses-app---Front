import * as WebBrowser from 'expo-web-browser';

// Web only: the login popup ends here, and this hands its URL back to the opener and closes it.
WebBrowser.maybeCompleteAuthSession();

export default function AuthCallback() {
  return null;
}
