// Written with the help of Claude
// The map an organization places a new venue on, on Android and iOS; the web build uses point-picker-map.web.tsx. The
// pin stays in the middle of the screen and the map moves under it, as in Д2.1. Read-only, it shows a listing's place
// and does not move.
import { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import MapView, { type Region } from 'react-native-maps';

import { clampToKyiv, isInKyiv, KYIV_CENTER, type MapPoint } from './kyiv';

// About the streets around one building.
const STREET_DELTA = 0.01;

export type PointPickerMapProps = {
  /** Where the map starts; the city centre without it. */
  initial?: MapPoint;
  /** The point under the pin, each time the map stops moving. */
  onMove?: (center: MapPoint) => void;
  /** The map stays on `initial`: no panning, zooming or rotating, so the pin keeps pointing at it. */
  readOnly?: boolean;
  /** Each new object moves the map there, e.g. to a place picked in the search; the move then reaches `onMove`. */
  target?: MapPoint;
};

export function PointPickerMap({ initial = KYIV_CENTER, onMove, readOnly = false, target }: PointPickerMapProps) {
  const map = useRef<MapView>(null);

  useEffect(() => {
    if (!target) return;
    map.current?.animateToRegion(
      { latitude: target.lat, longitude: target.lng, latitudeDelta: STREET_DELTA, longitudeDelta: STREET_DELTA },
      400,
    );
  }, [target]);

  // A map moved away from the city comes back to its edge, and only a point in the city is reported.
  const settle = ({ latitude, longitude, latitudeDelta, longitudeDelta }: Region) => {
    const center = { lat: latitude, lng: longitude };
    if (isInKyiv(center)) {
      onMove?.(center);
      return;
    }
    const { lat, lng } = clampToKyiv(center);
    map.current?.animateToRegion({ latitude: lat, longitude: lng, latitudeDelta, longitudeDelta }, 200);
  };

  return (
    <MapView
      ref={map}
      style={StyleSheet.absoluteFill}
      initialRegion={{
        latitude: initial.lat,
        longitude: initial.lng,
        latitudeDelta: STREET_DELTA,
        longitudeDelta: STREET_DELTA,
      }}
      minZoomLevel={10}
      // The app is always light (app.json); the map would follow the phone's dark mode by default.
      userInterfaceStyle="light"
      showsMyLocationButton={false}
      showsPointsOfInterests={false}
      toolbarEnabled={false}
      scrollEnabled={!readOnly}
      zoomEnabled={!readOnly}
      rotateEnabled={!readOnly}
      pitchEnabled={!readOnly}
      onRegionChangeComplete={readOnly ? undefined : settle}
    />
  );
}
