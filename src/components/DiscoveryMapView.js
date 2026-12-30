import React from "react";
import MapView, { Marker } from "react-native-maps";
export default function DiscoveryMapView({
  center,
  members,
  requests,
  navigation,
}) {
  const coords = (p) => ({ longitude: p[0], latitude: p[1] });
  return (
    <MapView
      key={center ? "located" : "initial"}
      style={{ flex: 1 }}
      showsUserLocation
      initialRegion={
        center
          ? { ...coords(center), latitudeDelta: 0.12, longitudeDelta: 0.12 }
          : undefined
      }
    >
      {members.map((u) => (
        <Marker
          key={u._id}
          coordinate={coords(u.point)}
          title={u.name}
          onCalloutPress={() => navigation.navigate("Member", { id: u._id })}
        />
      ))}
      {requests.map((i) => (
        <Marker
          key={i._id}
          coordinate={coords(i.location.coordinates)}
          pinColor="purple"
          title={i.category}
          description={i.message}
          onCalloutPress={() =>
            navigation.navigate("Request chat", { room: i._id })
          }
        />
      ))}
    </MapView>
  );
}
