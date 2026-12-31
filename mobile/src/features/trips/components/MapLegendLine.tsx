import { StyleSheet, View } from 'react-native';

type MapLegendLineProps = {
  color: string;
  dashed?: boolean;
};

export default function MapLegendLine({
  color,
  dashed = false,
}: MapLegendLineProps) {
  return (
    <View style={styles.line}>
      {dashed ? (
        <>
          <View
            style={[
              styles.dash,
              styles.shortDash,
              { backgroundColor: color },
            ]}
          />
          <View style={styles.gap} />
          <View
            style={[
              styles.dot,
              { backgroundColor: color },
            ]}
          />
          <View style={styles.gap} />
          <View
            style={[
              styles.dash,
              styles.shortDash,
              { backgroundColor: color },
            ]}
          />
          <View style={styles.gap} />
          <View
            style={[
              styles.dot,
              { backgroundColor: color },
            ]}
          />
        </>
      ) : (
        <View
          style={[
            styles.dash,
            styles.solidLine,
            { backgroundColor: color },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  line: {
    width: 18,
    height: 4,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 6,
  },
  dash: {
    height: 4,
    borderRadius: 2,
  },
  shortDash: {
    width: 4,
  },
  dot: {
    width: 2,
    height: 2,
    borderRadius: 1,
  },
  gap: {
    width: 2,
  },
  solidLine: {
    width: 18,
  },
});
