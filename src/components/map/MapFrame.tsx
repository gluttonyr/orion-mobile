import { forwardRef, useImperativeHandle, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

export type MapFrameHandle = { run: (js: string) => void };
export type MapFrameProps = { html: string; onMessage: (data: string) => void; onError: () => void };

/** Téléphone : la page de carte tourne dans une WebView. */
export const MapFrame = forwardRef<MapFrameHandle, MapFrameProps>(function MapFrame({ html, onMessage, onError }, ref) {
  const web = useRef<WebView>(null);
  useImperativeHandle(ref, () => ({ run: (js: string) => web.current?.injectJavaScript(`${js}; true;`) }), []);
  return (
    <WebView
      ref={web}
      source={{ html, baseUrl: 'https://orion.local/' }}
      originWhitelist={['*']}
      onMessage={(event) => onMessage(event.nativeEvent.data)}
      onError={onError}
      javaScriptEnabled
      scrollEnabled={false}
      overScrollMode="never"
      nestedScrollEnabled
      style={StyleSheet.absoluteFill}
    />
  );
});
