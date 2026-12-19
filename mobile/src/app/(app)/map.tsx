import MapView, {
  Marker,
  type Region,
} from 'react-native-maps';
import { StyleSheet } from 'react-native';

const initialRegion: Region = {
  latitude: 51.413315,
  longitude: 16.197038,
  latitudeDelta: 0.02,
  longitudeDelta: 0.02,
};

export default function MapScreen() {
  return (
    <MapView
      style={styles.map}
      initialRegion={initialRegion}
      scrollEnabled
      zoomEnabled
    >
      <Marker
        coordinate={{
          latitude: initialRegion.latitude,
          longitude: initialRegion.longitude,
        }}
        title="Stadion Zagłębia"
        description="Przykładowy punkt podróży"
      />
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: {
    flex: 1,
  },
});
